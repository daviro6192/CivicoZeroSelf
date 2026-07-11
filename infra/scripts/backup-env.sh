#!/usr/bin/env bash
set -euo pipefail

# backup .env files to backup vps (encrypted)

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

LABEL="$(date +%Y%m%d_%H%M%S)"
ENV_BACKUP="${LOCAL_BACKUP_DIR}/env/env_${LABEL}.gpg"

mkdir -p "${LOCAL_BACKUP_DIR}/env"

log "backing up .env files"

tar -czf - -C "${PROJECT_DIR}" .env | \
  gpg --batch --yes --symmetric --cipher-algo AES256 \
      --passphrase-file "${GPG_PASSPHRASE_FILE}" \
      --output "${ENV_BACKUP}"

rsync -az --timeout=60 \
  "${ENV_BACKUP}" \
  "${BACKUP_VPS_USER}@${BACKUP_VPS_HOST}:${REMOTE_BACKUP_DIR}/env/"

log "env backup complete: ${ENV_BACKUP}"
