#!/usr/bin/env bash
set -euo pipefail

# full restore: .env + git clone + docker up + restore db + restore storage
# usage: full-restore.sh <backup-vps-host> [commit-sha]
# run on the NEW vps where you want to restore

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

BACKUP_HOST="${1:?usage: full-restore.sh <backup-vps-host> [commit-sha]}"
COMMIT_SHA="${2:-latest}"
PROJECT_DIR="${PROJECT_DIR:-/opt/civicozero}"
DB_USER="${DB_USER:-civicozero}"
DB_NAME="${DB_NAME:-civicozero}"
REMOTE_BACKUP_DIR="${REMOTE_BACKUP_DIR:-/opt/civicozero/backups}"
GPG_PASSPHRASE_FILE="${GPG_PASSPHRASE_FILE:-/opt/civicozero/.gpg-passphrase}"

log() { echo "[$(date '+%H:%M:%S')] $*"; }

log "=== FULL RESTORE START ==="

# step 1: restore .env
log "step 1/5: restoring .env"
LATEST_ENV=$(ssh "${BACKUP_HOST}" "ls -t ${REMOTE_BACKUP_DIR}/env/*.gpg | head -1")
scp "${BACKUP_HOST}:${LATEST_ENV}" /tmp/env_restore.gpg
gpg --batch --yes --decrypt \
    --passphrase-file "${GPG_PASSPHRASE_FILE}" \
    /tmp/env_restore.gpg \
  | tar -xzf - -C "${PROJECT_DIR}"
rm -f /tmp/env_restore.gpg
log ".env restored"

# step 2: clone and checkout
log "step 2/5: cloning repository"
if [ ! -d "${PROJECT_DIR}/.git" ]; then
  git clone git@github.com:gabry-ts/civicozero.git "${PROJECT_DIR}"
fi
cd "${PROJECT_DIR}"
git fetch --all
if [ "${COMMIT_SHA}" = "latest" ]; then
  git checkout main
  git pull origin main
else
  git checkout "${COMMIT_SHA}"
fi
log "code at: $(git rev-parse --short HEAD)"

# step 3: start infrastructure
log "step 3/5: starting docker stack"
docker compose -f docker-compose.prod.yml up -d db redis garage
log "waiting for db..."
sleep 10

# step 4: restore database
log "step 4/5: restoring database"
LATEST_DB=$(ssh "${BACKUP_HOST}" "ls -t ${REMOTE_BACKUP_DIR}/db/*.sql.gz.gpg | head -1")
scp "${BACKUP_HOST}:${LATEST_DB}" /tmp/db_restore.gpg

gpg --batch --yes --decrypt \
    --passphrase-file "${GPG_PASSPHRASE_FILE}" \
    /tmp/db_restore.gpg \
  | gunzip \
  | docker exec -i civicozero-db-1 psql -U "${DB_USER}" -d "${DB_NAME}" --quiet

rm -f /tmp/db_restore.gpg
log "database restored"

# step 5: restore storage
log "step 5/5: restoring storage buckets"
for BUCKET in documents exports backups; do
  rclone sync \
    "${BACKUP_HOST}:${REMOTE_BACKUP_DIR}/storage/${BUCKET}" \
    "garage:${BUCKET}" \
    --transfers=4
  log "bucket ${BUCKET} restored"
done

# start app
log "starting application containers"
docker compose -f docker-compose.prod.yml up -d

log "=== FULL RESTORE COMPLETE ==="
log "verify at: https://civicozero.it"
