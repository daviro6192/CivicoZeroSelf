#!/usr/bin/env bash
set -euo pipefail

# switch cloudflare tunnel to point to a different vps
# usage: switch-tunnel.sh <new-vps-ip>
# requires: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_TUNNEL_ID

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

NEW_VPS_IP="${1:?usage: switch-tunnel.sh <new-vps-ip>}"

CF_API="${CLOUDFLARE_API_TOKEN:?set CLOUDFLARE_API_TOKEN}"
CF_ACCOUNT="${CLOUDFLARE_ACCOUNT_ID:?set CLOUDFLARE_ACCOUNT_ID}"
CF_TUNNEL="${CLOUDFLARE_TUNNEL_ID:?set CLOUDFLARE_TUNNEL_ID}"
CF_BASE="https://api.cloudflare.com/client/v4"

log "switching tunnel ${CF_TUNNEL} to ${NEW_VPS_IP}"

# update tunnel configuration
RESPONSE=$(curl -s -X PUT \
  "${CF_BASE}/accounts/${CF_ACCOUNT}/cfd_tunnels/${CF_TUNNEL}/configurations" \
  -H "Authorization: Bearer ${CF_API}" \
  -H "Content-Type: application/json" \
  -d "{
    \"config\": {
      \"ingress\": [
        {
          \"hostname\": \"civicozero.it\",
          \"service\": \"http://${NEW_VPS_IP}:3001\",
          \"path\": \"*\"
        },
        {
          \"hostname\": \"civicozero.it\",
          \"service\": \"http://${NEW_VPS_IP}:3000\",
          \"path\": \"api/*\"
        },
        {
          \"service\": \"http_status:404\"
        }
      ]
    }
  }")

SUCCESS=$(echo "${RESPONSE}" | grep -o '"success":true' || true)

if [ -n "${SUCCESS}" ]; then
  log "tunnel switched successfully to ${NEW_VPS_IP}"
else
  log "ERROR: tunnel switch failed"
  echo "${RESPONSE}"
  exit 1
fi
