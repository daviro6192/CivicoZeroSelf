#!/usr/bin/env bash
set -euo pipefail

GARAGE_ADMIN=${GARAGE_ADMIN_URL:-http://localhost:3903}
ADMIN_TOKEN=${GARAGE_ADMIN_TOKEN:-dev-admin-token-change-in-prod}
KEY_NAME=${GARAGE_KEY_NAME:-civicozero}
CREDS_DIR=${GARAGE_CREDS_DIR:-/creds}
CREDS_FILE="$CREDS_DIR/garage.env"
BUCKETS=("documents" "exports" "backups")

if [ -f "$CREDS_FILE" ] && [ -s "$CREDS_FILE" ]; then
  echo "Garage already initialized: $CREDS_FILE exists"
  exit 0
fi

echo "Waiting for Garage admin api at $GARAGE_ADMIN..."
until curl -sf "$GARAGE_ADMIN/health" > /dev/null 2>&1; do
  sleep 1
done

echo "Garage is ready. Getting cluster status..."
CLUSTER_STATUS=$(curl -sf "$GARAGE_ADMIN/v1/status" \
  -H "Authorization: Bearer $ADMIN_TOKEN")

NODE_ID=$(echo "$CLUSTER_STATUS" | jq -r '.node')
echo "Node: $NODE_ID"

LAYOUT=$(curl -sf "$GARAGE_ADMIN/v1/layout" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
ROLES=$(echo "$LAYOUT" | jq '.roles | length')

if [ "$ROLES" = "0" ]; then
  echo "Configuring layout..."
  curl -sf "$GARAGE_ADMIN/v1/layout" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d "[{\"id\": \"$NODE_ID\", \"zone\": \"dc1\", \"capacity\": 1073741824, \"tags\": []}]" \
    -X POST > /dev/null

  CURRENT_VERSION=$(echo "$LAYOUT" | jq '.version')
  NEXT_VERSION=$((CURRENT_VERSION + 1))

  curl -sf "$GARAGE_ADMIN/v1/layout/apply" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"version\": $NEXT_VERSION}" \
    -X POST > /dev/null

  echo "Layout applied (version $NEXT_VERSION)"
fi

for BUCKET in "${BUCKETS[@]}"; do
  echo "Ensuring bucket: $BUCKET"
  curl -sf "$GARAGE_ADMIN/v1/bucket" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"globalAlias\": \"$BUCKET\"}" \
    -X POST > /dev/null 2>&1 || true
done

echo "Creating API key '$KEY_NAME'..."
KEY_RESPONSE=$(curl -s -w '\n%{http_code}' "$GARAGE_ADMIN/v1/key" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"name\": \"$KEY_NAME\"}" \
  -X POST)

KEY_STATUS=$(echo "$KEY_RESPONSE" | tail -1)
KEY_BODY=$(echo "$KEY_RESPONSE" | sed '$d')

if [ "$KEY_STATUS" != "200" ]; then
  echo "ERROR: failed to create key (status=$KEY_STATUS)"
  echo "Response: $KEY_BODY"
  exit 1
fi

ACCESS_KEY=$(echo "$KEY_BODY" | jq -r '.accessKeyId')
SECRET_KEY=$(echo "$KEY_BODY" | jq -r '.secretAccessKey')
KEY_ID="$ACCESS_KEY"

for BUCKET in "${BUCKETS[@]}"; do
  echo "Granting key access to bucket: $BUCKET"
  BUCKET_INFO=$(curl -s "$GARAGE_ADMIN/v1/bucket?globalAlias=$BUCKET" \
    -H "Authorization: Bearer $ADMIN_TOKEN")
  BUCKET_ID=$(echo "$BUCKET_INFO" | jq -r '.id')

  if [ -z "$BUCKET_ID" ] || [ "$BUCKET_ID" = "null" ]; then
    echo "ERROR: bucket $BUCKET not found. Response: $BUCKET_INFO"
    exit 1
  fi

  ALLOW_RESPONSE=$(curl -s -w '\n%{http_code}' "$GARAGE_ADMIN/v1/bucket/allow" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"bucketId\": \"$BUCKET_ID\", \"accessKeyId\": \"$KEY_ID\", \"permissions\": {\"read\": true, \"write\": true, \"owner\": true}}" \
    -X POST)
  ALLOW_STATUS=$(echo "$ALLOW_RESPONSE" | tail -1)
  if [ "$ALLOW_STATUS" != "200" ]; then
    echo "ERROR: failed to grant access to $BUCKET (status=$ALLOW_STATUS)"
    echo "Response: $(echo "$ALLOW_RESPONSE" | sed '$d')"
    exit 1
  fi
done

mkdir -p "$CREDS_DIR"
cat > "$CREDS_FILE" <<EOF
S3_ACCESS_KEY=$ACCESS_KEY
S3_SECRET_KEY=$SECRET_KEY
EOF
chmod 644 "$CREDS_FILE"

echo ""
echo "=== Garage initialized ==="
echo "Credentials written to $CREDS_FILE"
echo "Buckets: ${BUCKETS[*]}"
