#!/usr/bin/env bash
set -Eeuo pipefail

ZIP_INPUT="${1:-}"
if [[ -z "$ZIP_INPUT" || ! -s "$ZIP_INPUT" ]]; then
  echo "사용법: bash install-sobija-api.sh /path/to/sobija-api.zip" >&2
  exit 2
fi
ZIP="$(realpath "$ZIP_INPUT")"
ZIP_DIR="$(dirname "$ZIP")"
ZIP_BASE="$(basename "$ZIP")"
SIDECAR="$ZIP.sha256"
if [[ ! -s "$SIDECAR" ]]; then
  echo "중단: 외부 SHA-256 sidecar가 없습니다: $SIDECAR" >&2
  exit 1
fi
(
  cd "$ZIP_DIR"
  sha256sum -c "${ZIP_BASE}.sha256"
)
unzip -tq "$ZIP" >/dev/null

WORK="$(mktemp -d "${TMPDIR:-/tmp}/sobija-api-install.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT
unzip -q "$ZIP" -d "$WORK"
PACKAGE="$WORK/sobija-api"
BUNDLE="$PACKAGE/dist/index.js"
test -s "$BUNDLE"
test -s "$PACKAGE/checksums.sha256"
test -s "$PACKAGE/install-sobija-api.sh"
(
  cd "$PACKAGE"
  sha256sum -c checksums.sha256
)
node --check "$BUNDLE"
grep -q 'totalQuantity' "$BUNDLE" || { echo "중단: totalQuantity가 없는 API bundle입니다." >&2; exit 1; }
grep -q 'total_quantity' "$BUNDLE" || { echo "중단: total_quantity 호환 필드가 없는 API bundle입니다." >&2; exit 1; }

API_FILE="/srv/tinkerbell/dist/index.js"
API_DIR="$(dirname "$API_FILE")"
ENV_FILE="/etc/tinkerbell/api.env"
SERVICE="tinkerbell-api.service"
HEALTH_URL="http://127.0.0.1:3000/api/health"
for path in "$API_FILE" "$ENV_FILE"; do
  sudo test -s "$path" || { echo "중단: 필요한 기존 파일이 없습니다: $path" >&2; exit 1; }
done
sudo systemctl is-active --quiet "$SERVICE" || { echo "중단: $SERVICE가 활성 상태가 아닙니다." >&2; exit 1; }

STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP="${API_FILE}.backup.${STAMP}"
NEW_FILE="${API_DIR}/.index.js.new.${STAMP}"
sudo cp -a "$API_FILE" "$BACKUP"

rollback() {
  echo "API_HEALTH=FAIL; restoring the previous bundle" >&2
  if sudo test -s "$BACKUP"; then
    sudo install -o tinkerbell -g tinkerbell -m 0640 "$BACKUP" "$NEW_FILE.rollback"
    sudo mv -f "$NEW_FILE.rollback" "$API_FILE"
    sudo systemctl restart "$SERVICE" || true
  fi
  echo "API_ROLLBACK_BACKUP=$BACKUP" >&2
}

if ! sudo install -o tinkerbell -g tinkerbell -m 0640 "$BUNDLE" "$NEW_FILE"; then
  rollback
  exit 1
fi
if ! sudo mv -f "$NEW_FILE" "$API_FILE"; then
  rollback
  exit 1
fi
if ! sudo systemctl restart "$SERVICE"; then
  rollback
  exit 1
fi

HEALTH=""
for attempt in {1..15}; do
  if HEALTH="$(curl --silent --show-error --fail --max-time 3 "$HEALTH_URL" 2>/dev/null)" && [[ "$HEALTH" == *'"status":"ok"'* ]]; then
    break
  fi
  HEALTH=""
  sleep 1
done
if [[ -z "$HEALTH" ]]; then
  rollback
  exit 1
fi

sudo systemctl is-active --quiet "$SERVICE" || { rollback; exit 1; }
printf 'API_BACKUP=%s\n' "$BACKUP"
printf 'API_UPDATE=OK\nAPI_HEALTH=%s\n' "$HEALTH"
printf 'STATIC_SITES=UNCHANGED\nNGINX_ENV_DATABASE=UNCHANGED\n'
