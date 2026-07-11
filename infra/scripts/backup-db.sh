#!/usr/bin/env bash
set -euo pipefail

# pg_dump → gzip → gpg → rsync to backup vps
# usage: backup-db.sh [label]
# label defaults to timestamp, used in filename

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

LABEL="${1:-$(date +%Y%m%d_%H%M%S)}"
DUMP_FILE="${LOCAL_BACKUP_DIR}/db/civicozero_${LABEL}.sql.gz.gpg"

mkdir -p "${LOCAL_BACKUP_DIR}/db"

log "starting database backup: ${LABEL}"

docker exec civicozero-db-1 pg_dump \
  -U "${DB_USER}" \
  -d "${DB_NAME}" \
  --no-owner \
  --no-privileges \
  --format=plain \
  | gzip \
  | gpg --batch --yes --symmetric --cipher-algo AES256 \
        --passphrase-file "${GPG_PASSPHRASE_FILE}" \
        --output "${DUMP_FILE}"

DUMP_SIZE=$(du -h "${DUMP_FILE}" | cut -f1)
log "dump created: ${DUMP_FILE} (${DUMP_SIZE})"

rsync -az --timeout=60 \
  "${DUMP_FILE}" \
  "${BACKUP_VPS_USER}@${BACKUP_VPS_HOST}:${REMOTE_BACKUP_DIR}/db/"

log "backup synced to ${BACKUP_VPS_HOST}"
log "database backup complete: ${LABEL}"
