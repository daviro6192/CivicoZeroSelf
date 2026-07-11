#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
COMPOSE_FILE="$REPO_ROOT/docker-compose.test.yml"
TIMEOUT=90

echo "[e2e-bootstrap] starting test containers..."
docker compose -f "$COMPOSE_FILE" up -d

echo "[e2e-bootstrap] waiting for healthy services (timeout: ${TIMEOUT}s)..."
START=$(date +%s)

for SERVICE in "postgres-test" "redis-test"; do
  while true; do
    ELAPSED=$(( $(date +%s) - START ))
    if [ "$ELAPSED" -ge "$TIMEOUT" ]; then
      echo "[e2e-bootstrap] ERROR: timeout waiting for $SERVICE"
      exit 1
    fi
    STATUS=$(docker compose -f "$COMPOSE_FILE" ps "$SERVICE" --format json 2>/dev/null | jq -r '.Health // "unknown"' 2>/dev/null || echo "unknown")
    if [ "$STATUS" = "healthy" ]; then
      echo "[e2e-bootstrap] $SERVICE is healthy"
      break
    fi
    sleep 2
  done
done

# garage-test: wait for running state (healthcheck unreliable before layout init)
while true; do
  ELAPSED=$(( $(date +%s) - START ))
  if [ "$ELAPSED" -ge "$TIMEOUT" ]; then
    echo "[e2e-bootstrap] ERROR: timeout waiting for garage-test"
    exit 1
  fi
  STATE=$(docker compose -f "$COMPOSE_FILE" ps garage-test --format json 2>/dev/null | jq -r '.State // "unknown"' 2>/dev/null || echo "unknown")
  if [ "$STATE" = "running" ]; then
    echo "[e2e-bootstrap] garage-test is running"
    break
  fi
  sleep 2
done

echo "[e2e-bootstrap] waiting for garage-init-test to complete..."
while true; do
  ELAPSED=$(( $(date +%s) - START ))
  if [ "$ELAPSED" -ge "$TIMEOUT" ]; then
    echo "[e2e-bootstrap] ERROR: timeout waiting for garage-init-test"
    exit 1
  fi
  EXIT_CODE=$(docker compose -f "$COMPOSE_FILE" ps -a garage-init-test --format json 2>/dev/null | jq -r '.ExitCode // "-1"' 2>/dev/null || echo "-1")
  STATE=$(docker compose -f "$COMPOSE_FILE" ps -a garage-init-test --format json 2>/dev/null | jq -r '.State // "unknown"' 2>/dev/null || echo "unknown")
  if [ "$STATE" = "exited" ] && [ "$EXIT_CODE" = "0" ]; then
    echo "[e2e-bootstrap] garage-init-test completed successfully"
    break
  elif [ "$STATE" = "exited" ] && [ "$EXIT_CODE" != "0" ]; then
    echo "[e2e-bootstrap] ERROR: garage-init-test exited with code $EXIT_CODE"
    docker compose -f "$COMPOSE_FILE" logs garage-init-test
    exit 1
  fi
  sleep 2
done

echo "[e2e-bootstrap] extracting garage credentials..."
PROJECT_NAME=$(docker compose -f "$COMPOSE_FILE" config --format json | jq -r '.name')
VOLUME_NAME="${PROJECT_NAME}_garagecreds-test"
GARAGE_ENV=$(docker run --rm -v "${VOLUME_NAME}:/creds" alpine cat /creds/garage.env 2>/dev/null || echo "")

if [ -z "$GARAGE_ENV" ]; then
  echo "[e2e-bootstrap] ERROR: could not read garage credentials"
  exit 1
fi

S3_ACCESS_KEY=$(echo "$GARAGE_ENV" | grep "S3_ACCESS_KEY" | cut -d'=' -f2)
S3_SECRET_KEY=$(echo "$GARAGE_ENV" | grep "S3_SECRET_KEY" | cut -d'=' -f2)

ENV_TEST_LOCAL="$REPO_ROOT/apps/api/.env.test.local"
cat > "$ENV_TEST_LOCAL" <<EOF
S3_ACCESS_KEY=$S3_ACCESS_KEY
S3_SECRET_KEY=$S3_SECRET_KEY
EOF
echo "[e2e-bootstrap] wrote credentials to $ENV_TEST_LOCAL"

echo "[e2e-bootstrap] running prisma migrate deploy..."
cd "$REPO_ROOT"
pnpm --filter @civicozero/api exec dotenv -e .env.test -e .env.test.local -- pnpm prisma migrate deploy 2>&1 || {
  echo "[e2e-bootstrap] ERROR: prisma migrate failed"
  exit 1
}

echo "[e2e-bootstrap] running e2e seed..."
pnpm --filter @civicozero/api exec dotenv -e .env.test -e .env.test.local -- pnpm tsx prisma/seed-e2e.ts 2>&1 || {
  echo "[e2e-bootstrap] ERROR: seed failed"
  exit 1
}

echo "[e2e-bootstrap] ready"
