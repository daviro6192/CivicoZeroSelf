#!/usr/bin/env bash
set -euo pipefail

# rollback to a previous docker image by commit sha
# usage: rollback.sh <commit-sha>

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
source "${SCRIPT_DIR}/common.sh"

COMMIT_SHA="${1:?usage: rollback.sh <commit-sha>}"
REGISTRY="ghcr.io/gabry-ts"

log "rolling back to commit: ${COMMIT_SHA}"

# verify images exist
for APP in civicozero-api civicozero-web civicozero-sanity; do
  IMAGE="${REGISTRY}/${APP}:${COMMIT_SHA}"
  log "pulling ${IMAGE}"
  docker pull "${IMAGE}" || {
    log "ERROR: image not found: ${IMAGE}"
    exit 1
  }
done

# update compose override with pinned images
cd "${PROJECT_DIR:-/opt/civicozero}"

cat > docker-compose.override.yml <<EOF
services:
  api:
    image: ${REGISTRY}/civicozero-api:${COMMIT_SHA}
  web:
    image: ${REGISTRY}/civicozero-web:${COMMIT_SHA}
  sanity:
    image: ${REGISTRY}/civicozero-sanity:${COMMIT_SHA}
EOF

log "restarting with pinned images"
docker compose -f docker-compose.prod.yml -f docker-compose.override.yml up -d api web sanity

log "rollback complete to ${COMMIT_SHA}"
log "verify the app is working, then remove docker-compose.override.yml when stable"
