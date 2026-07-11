#!/usr/bin/env bash
set -euo pipefail

# rclone sync garage buckets to backup vps (daily)

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

log "starting storage backup"

for BUCKET in documents exports backups; do
  log "syncing bucket: ${BUCKET}"

  rclone sync \
    "garage:${BUCKET}" \
    "${BACKUP_VPS_USER}@${BACKUP_VPS_HOST}:${REMOTE_BACKUP_DIR}/storage/${BUCKET}" \
    --transfers=4 \
    --checkers=8 \
    --log-level=NOTICE

  log "bucket ${BUCKET} synced"
done

log "storage backup complete"
