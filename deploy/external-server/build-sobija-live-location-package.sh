#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
OUT_DIR="${1:-/home/ubuntu/tinkops-deliverables}"
ZIP_NAME="sobija_live_location.zip"
SRC="$ROOT/consumer/dist/public"
STAGE="$(mktemp -d "${TMPDIR:-/tmp}/sobija-live-location.XXXXXX")"
trap 'rm -rf -- "$STAGE"' EXIT

command -v pnpm >/dev/null || { echo "pnpm을 찾을 수 없습니다." >&2; exit 1; }
command -v zip >/dev/null || { echo "zip을 찾을 수 없습니다." >&2; exit 1; }
command -v sha256sum >/dev/null || { echo "sha256sum을 찾을 수 없습니다." >&2; exit 1; }

pnpm --dir "$ROOT/consumer" run build
[[ -s "$SRC/index.html" ]] || { echo "Consumer 빌드 결과가 없습니다: $SRC/index.html" >&2; exit 1; }

mkdir -p "$OUT_DIR" "$STAGE/consumer"
cp -a "$SRC/." "$STAGE/consumer/"
install -m 0755 "$ROOT/deploy/external-server/install-sobija-live-location.sh" "$STAGE/install-sobija-live-location.sh"
install -m 0644 "$ROOT/deploy/external-server/README-Sobija-Live-Location.ko.md" "$STAGE/README-Sobija-Live-Location.ko.md"

(
  cd "$STAGE"
  find consumer -type f -print0 | sort -z | xargs -0 sha256sum > checksums.sha256
  sha256sum install-sobija-live-location.sh README-Sobija-Live-Location.ko.md >> checksums.sha256
  sha256sum -c checksums.sha256 >/dev/null
)

OUT="$OUT_DIR/$ZIP_NAME"
rm -f -- "$OUT" "$OUT.sha256"
(
  cd "$STAGE"
  zip -qr "$OUT" consumer install-sobija-live-location.sh README-Sobija-Live-Location.ko.md checksums.sha256
)
unzip -tq "$OUT"
HASH="$(sha256sum "$OUT" | awk '{print $1}')"
printf '%s  %s\n' "$HASH" "$ZIP_NAME" > "$OUT.sha256"
bash -n "$STAGE/install-sobija-live-location.sh"
printf 'PACKAGE=%s\n' "$OUT"
printf 'SHA256=%s\n' "$HASH"
printf 'PACKAGE_BYTES=%s\n' "$(stat -c '%s' "$OUT")"
