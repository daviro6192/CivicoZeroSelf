#!/usr/bin/env bash
set -euo pipefail

# test restore from latest backup on backup vps (weekly cron)
# creates a temporary postgres container, restores, runs a sanity check

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

BACKUP_ROOT="${REMOTE_BACKUP_DIR:-/opt/civicozero/backups}"
VERIFY_CONTAINER="civicozero-verify-db"
VERIFY_PORT=15432

log "starting backup verification"

LATEST=$(find "${BACKUP_ROOT}/db" -name "*.sql.gz.gpg" -type f | sort -r | head -1)
if [ -z "${LATEST}" ]; then
  log "ERROR: no backup found to verify"
  exit 1
fi

log "verifying: ${LATEST}"

# cleanup any previous verification container
docker rm -f "${VERIFY_CONTAINER}" 2>/dev/null || true

# start temporary postgres
docker run -d \
  --name "${VERIFY_CONTAINER}" \
  -e POSTGRES_USER="${DB_USER}" \
  -e POSTGRES_PASSWORD="${DB_PASS}" \
  -e POSTGRES_DB="${DB_NAME}" \
  -p "127.0.0.1:${VERIFY_PORT}:5432" \
  postgres:15-alpine

log "waiting for verify db to be ready"
for i in $(seq 1 30); do
  if docker exec "${VERIFY_CONTAINER}" pg_isready -U "${DB_USER}" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

# decrypt and restore
gpg --batch --yes --decrypt \
    --passphrase-file "${GPG_PASSPHRASE_FILE}" \
    "${LATEST}" \
  | gunzip \
  | docker exec -i "${VERIFY_CONTAINER}" \
      psql -U "${DB_USER}" -d "${DB_NAME}" --quiet

# sanity check: verify tables exist and have rows
TABLE_COUNT=$(docker exec "${VERIFY_CONTAINER}" psql -U "${DB_USER}" -d "${DB_NAME}" -tAc \
  "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';")

USER_COUNT=$(docker exec "${VERIFY_CONTAINER}" psql -U "${DB_USER}" -d "${DB_NAME}" -tAc \
  "SELECT count(*) FROM users;" 2>/dev/null || echo "0")

log "tables: ${TABLE_COUNT}, users: ${USER_COUNT}"

# cleanup
docker rm -f "${VERIFY_CONTAINER}" >/dev/null 2>&1

if [ "${TABLE_COUNT}" -gt 0 ] && [ "${USER_COUNT}" -gt 0 ]; then
  log "PASS: backup verification successful"
else
  log "FAIL: backup verification failed (tables=${TABLE_COUNT}, users=${USER_COUNT})"
  exit 1
fi
