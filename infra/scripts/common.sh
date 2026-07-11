#!/usr/bin/env bash
# shared config for all infra scripts

export PROJECT_DIR="${PROJECT_DIR:-/opt/civicozero}"
export LOCAL_BACKUP_DIR="${LOCAL_BACKUP_DIR:-/opt/civicozero/backups}"
export REMOTE_BACKUP_DIR="${REMOTE_BACKUP_DIR:-/opt/civicozero/backups}"

export DB_USER="${DB_USER:-civicozero}"
export DB_PASS="${DB_PASS:-civicozero}"
export DB_NAME="${DB_NAME:-civicozero}"

export BACKUP_VPS_USER="${BACKUP_VPS_USER:-deploy}"
export BACKUP_VPS_HOST="${BACKUP_VPS_HOST:-backup.civicozero.it}"

export GPG_PASSPHRASE_FILE="${GPG_PASSPHRASE_FILE:-/opt/civicozero/.gpg-passphrase}"

log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"
}
