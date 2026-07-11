#!/usr/bin/env bash
set -euo pipefail

# GFS rotation: 4 daily, 7 weekly, 4 monthly, 1 yearly
# runs on backup vps via cron

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

BACKUP_ROOT="${REMOTE_BACKUP_DIR:-/opt/civicozero/backups}"

rotate_dir() {
  local dir="$1"
  local keep_daily="${2:-4}"
  local keep_weekly="${3:-7}"
  local keep_monthly="${4:-4}"
  local keep_yearly="${5:-1}"

  if [ ! -d "${dir}" ]; then
    return
  fi

  log "rotating ${dir}"

  local now
  now=$(date +%s)

  local daily_cutoff=$((now - 86400 * keep_daily))
  local weekly_cutoff=$((now - 604800 * keep_weekly))
  local monthly_cutoff=$((now - 2592000 * keep_monthly))
  local yearly_cutoff=$((now - 31536000 * keep_yearly))

  local kept=0
  local removed=0

  while IFS= read -r file; do
    local mtime
    mtime=$(stat -c %Y "${file}" 2>/dev/null || stat -f %m "${file}")
    local age=$((now - mtime))
    local days=$((age / 86400))

    local keep=false

    # daily: keep last N days
    if [ "${mtime}" -ge "${daily_cutoff}" ]; then
      keep=true
    # weekly: keep one per week
    elif [ "${mtime}" -ge "${weekly_cutoff}" ]; then
      local week
      week=$(date -d "@${mtime}" +%Y_%W 2>/dev/null || date -r "${mtime}" +%Y_%W)
      local marker="${dir}/.keep_weekly_${week}"
      if [ ! -f "${marker}" ]; then
        touch "${marker}"
        keep=true
      fi
    # monthly: keep one per month
    elif [ "${mtime}" -ge "${monthly_cutoff}" ]; then
      local month
      month=$(date -d "@${mtime}" +%Y_%m 2>/dev/null || date -r "${mtime}" +%Y_%m)
      local marker="${dir}/.keep_monthly_${month}"
      if [ ! -f "${marker}" ]; then
        touch "${marker}"
        keep=true
      fi
    # yearly: keep one per year
    elif [ "${mtime}" -ge "${yearly_cutoff}" ]; then
      local year
      year=$(date -d "@${mtime}" +%Y 2>/dev/null || date -r "${mtime}" +%Y)
      local marker="${dir}/.keep_yearly_${year}"
      if [ ! -f "${marker}" ]; then
        touch "${marker}"
        keep=true
      fi
    fi

    if [ "${keep}" = true ]; then
      kept=$((kept + 1))
    else
      rm -f "${file}"
      removed=$((removed + 1))
    fi
  done < <(find "${dir}" -maxdepth 1 -type f -name "*.gpg" | sort -r)

  # clean markers
  find "${dir}" -maxdepth 1 -name ".keep_*" -delete 2>/dev/null || true

  log "${dir}: kept=${kept} removed=${removed}"
}

rotate_dir "${BACKUP_ROOT}/db"
rotate_dir "${BACKUP_ROOT}/env"

log "rotation complete"
