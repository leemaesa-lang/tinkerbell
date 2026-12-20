#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

readonly RELEASE_SOURCE_ID='20261123T1059Z'
readonly RELEASES_ROOT='/srv/tinkerbell/releases'
readonly APP_ROOT='/srv/tinkerbell'
readonly CURRENT_LINK='/srv/tinkerbell/merchant-current'
readonly STATIC_SERVICE='tinkerbell-web-merchant.service'
readonly EXPECTED_OLD_JS_PATH='/assets/index-C0eVwaU8.js'
readonly EXPECTED_OLD_JS_SHA256='ae3a8a11d2b5192052ee29554d2a9b354972df52ede76ab8f4214b3e5e58d2d5'
readonly PUBLIC_ORIGIN='https://biz.tkb.ai.kr'
readonly EXPECTED_JS_PATH='/assets/index-DSKNRzhC.js'
readonly EXPECTED_JS_SHA256='7d58141ab213b300e1cb77cf9f611865ee2e28870d9fdaddfc9ac5635ad0d789'
ARCHIVE_PATH="${1:-}"

if [[ -z "$ARCHIVE_PATH" ]]; then
  echo "Usage: $0 /path/to/merchant-static-20261123T1059Z.tar.gz" >&2
  exit 2
fi
if (( EUID != 0 )); then
  echo 'ERROR: run this script as root.' >&2
  exit 2
fi
for cmd in tar sha256sum curl python3 readlink ln mv realpath find grep mktemp date awk sleep chmod mkdir rm systemctl; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "ERROR: required command missing: $cmd" >&2; exit 2; }
done
[[ -f "$ARCHIVE_PATH" ]] || { echo "ERROR: archive not found: $ARCHIVE_PATH" >&2; exit 2; }
ARCHIVE_PATH="$(realpath "$ARCHIVE_PATH")"
ARCHIVE_DIR="$(dirname "$ARCHIVE_PATH")"
ARCHIVE_CHECKSUM="${ARCHIVE_PATH}.sha256"
[[ -f "$ARCHIVE_CHECKSUM" ]] || { echo "ERROR: checksum file not found: $ARCHIVE_CHECKSUM" >&2; exit 2; }
(
  cd "$ARCHIVE_DIR"
  sha256sum --check "$(basename "$ARCHIVE_CHECKSUM")"
)

# Refuse to touch anything unless the previously observed Merchant release is still active.
[[ -d "$RELEASES_ROOT" ]] || { echo "ERROR: expected release root is missing: $RELEASES_ROOT" >&2; exit 2; }
[[ -L "$CURRENT_LINK" ]] || { echo "ERROR: expected Merchant symlink is missing: $CURRENT_LINK" >&2; exit 2; }
OLD_LINK_TEXT="$(readlink "$CURRENT_LINK")"
OLD_REAL="$(realpath "$CURRENT_LINK")"
case "$OLD_REAL" in
  "$RELEASES_ROOT"/*/www/business) ;;
  *) echo "ERROR: active Merchant target is outside the expected releases tree: $OLD_REAL" >&2; exit 2 ;;
esac
[[ -d "$OLD_REAL" && -f "$OLD_REAL/index.html" ]] || { echo "ERROR: active Merchant target is incomplete: $OLD_REAL" >&2; exit 2; }
grep -Fq "$EXPECTED_OLD_JS_PATH" "$OLD_REAL/index.html" || { echo 'ERROR: active Merchant HTML is not the expected prior release; no change made.' >&2; exit 2; }
[[ -f "$OLD_REAL/assets/index-C0eVwaU8.js" ]] || { echo 'ERROR: expected prior Merchant JS is missing; no change made.' >&2; exit 2; }
[[ "$(sha256sum "$OLD_REAL/assets/index-C0eVwaU8.js" | awk '{print $1}')" == "$EXPECTED_OLD_JS_SHA256" ]] || { echo 'ERROR: active on-disk prior JS hash differs; no change made.' >&2; exit 2; }
SERVICE_EXECSTART="$(systemctl show --property=ExecStart --value "$STATIC_SERVICE")"
[[ "$SERVICE_EXECSTART" == *'/usr/local/lib/tinkerbell-static/static-site-server.mjs'* ]] || { echo "ERROR: $STATIC_SERVICE does not match the expected static-site-server entrypoint; no change made." >&2; exit 2; }
systemctl is-active --quiet "$STATIC_SERVICE" || { echo "ERROR: $STATIC_SERVICE is not active; no change made." >&2; exit 2; }

TS="$(date -u +%Y%m%dT%H%M%SZ)"
# Also verify the public origin is still serving the exact prior bundle before taking a snapshot.
PREFLIGHT_DIR="$(mktemp -d /tmp/merchant-preflight.XXXXXX)"
if ! curl --fail --silent --show-error --location --connect-timeout 8 --max-time 25 \
    -H 'Cache-Control: no-cache' -H 'Pragma: no-cache' \
    "${PUBLIC_ORIGIN}/?__merchant_preflight=${TS}" -o "$PREFLIGHT_DIR/index.html" \
    || ! grep -Fq "$EXPECTED_OLD_JS_PATH" "$PREFLIGHT_DIR/index.html"; then
  rm -rf -- "$PREFLIGHT_DIR"
  echo 'ERROR: public Merchant HTML does not reference the expected prior bundle; no change made.' >&2
  exit 2
fi
if ! curl --fail --silent --show-error --location --connect-timeout 8 --max-time 30 \
    -H 'Cache-Control: no-cache' -H 'Pragma: no-cache' \
    "${PUBLIC_ORIGIN}${EXPECTED_OLD_JS_PATH}?__merchant_preflight=${TS}" -o "$PREFLIGHT_DIR/previous.js"; then
  rm -rf -- "$PREFLIGHT_DIR"
  echo 'ERROR: could not fetch the prior public Merchant bundle; no change made.' >&2
  exit 2
fi
PUBLIC_OLD_JS_SHA256="$(sha256sum "$PREFLIGHT_DIR/previous.js" | awk '{print $1}')"
rm -rf -- "$PREFLIGHT_DIR"
[[ "$PUBLIC_OLD_JS_SHA256" == "$EXPECTED_OLD_JS_SHA256" ]] || { echo "ERROR: prior public JS hash mismatch ($PUBLIC_OLD_JS_SHA256); no change made." >&2; exit 2; }

NEW_RELEASE_NAME="${RELEASE_SOURCE_ID}-merchant-static-${TS}"
NEW_RELEASE="${RELEASES_ROOT}/${NEW_RELEASE_NAME}"
BACKUP_ROOT="${APP_ROOT}/deployment-backups"
BACKUP_DIR="${BACKUP_ROOT}/merchant-${TS}"
[[ ! -e "$NEW_RELEASE" ]] || { echo "ERROR: refusing to overwrite existing release: $NEW_RELEASE" >&2; exit 2; }
mkdir -p "$BACKUP_ROOT"
mkdir -m 0700 "$BACKUP_DIR"

STAGE_DIR=''
LINK_TMP=''
VERIFY_DIR=''
CREATED_RELEASE=0
SWITCHED=0
SUCCESS=0

on_exit() {
  local rc=$?
  trap - EXIT
  set +e
  if [[ -n "$LINK_TMP" && -L "$LINK_TMP" ]]; then rm -f -- "$LINK_TMP"; fi
  if [[ -n "$STAGE_DIR" && -d "$STAGE_DIR" ]]; then rm -rf -- "$STAGE_DIR"; fi
  if [[ -n "$VERIFY_DIR" && -d "$VERIFY_DIR" ]]; then rm -rf -- "$VERIFY_DIR"; fi
  if (( rc != 0 && SWITCHED == 1 && SUCCESS == 0 )); then
    echo 'ERROR: post-switch validation failed; restoring the previous Merchant symlink and static service.' >&2
    local restore_link="${APP_ROOT}/.merchant-current.rollback.${TS}.$$"
    ln -s "$OLD_REAL" "$restore_link" && mv -Tf "$restore_link" "$CURRENT_LINK"
    systemctl restart "$STATIC_SERVICE"
    if [[ "$(realpath "$CURRENT_LINK" 2>/dev/null)" == "$OLD_REAL" ]] && systemctl is-active --quiet "$STATIC_SERVICE"; then
      echo "ROLLBACK=OK previous_target=$OLD_REAL service=$STATIC_SERVICE" >&2
    else
      echo "ROLLBACK=FAILED; restore manually from $BACKUP_DIR/rollback-state.txt" >&2
      rc=90
    fi
  fi
  if (( rc != 0 && SWITCHED == 0 && CREATED_RELEASE == 1 )); then rm -rf -- "$NEW_RELEASE"; fi
  exit "$rc"
}
trap on_exit EXIT

# Preserve the previous link and static payload before any active-link change.
printf 'previous_link_text=%s\nprevious_real_target=%s\nnew_release=%s\nsource_candidate=%s\nservice=%s\n' \
  "$OLD_LINK_TEXT" "$OLD_REAL" "$NEW_RELEASE" "$RELEASE_SOURCE_ID" "$STATIC_SERVICE" >"$BACKUP_DIR/rollback-state.txt"
chmod 0600 "$BACKUP_DIR/rollback-state.txt"
tar -C "$OLD_REAL" -czf "$BACKUP_DIR/previous-merchant-static.tar.gz" .
chmod 0600 "$BACKUP_DIR/previous-merchant-static.tar.gz"
sha256sum "$BACKUP_DIR/previous-merchant-static.tar.gz" >"$BACKUP_DIR/previous-merchant-static.tar.gz.sha256"
chmod 0600 "$BACKUP_DIR/previous-merchant-static.tar.gz.sha256"

# Reject path traversal, links, special files, duplicates, and unexpected archive members.
python3 - "$ARCHIVE_PATH" <<'PY'
import pathlib, sys, tarfile
archive = sys.argv[1]
manifest = 'MERCHANT-MANIFEST.sha256'
seen = set()
with tarfile.open(archive, 'r:gz') as tf:
    for member in tf.getmembers():
        raw = member.name
        if raw.startswith('/') or '\\' in raw:
            raise SystemExit(f'unsafe archive path: {raw!r}')
        parts = raw.rstrip('/').split('/')
        if not parts or any(part in ('', '.', '..') for part in parts):
            raise SystemExit(f'unsafe archive path: {raw!r}')
        name = '/'.join(parts)
        if name in seen:
            raise SystemExit(f'duplicate archive member: {name!r}')
        seen.add(name)
        if not (name == manifest or name == 'merchant-static' or name.startswith('merchant-static/')):
            raise SystemExit(f'unexpected archive member: {name!r}')
        if not (member.isfile() or member.isdir()):
            raise SystemExit(f'non-regular archive member: {name!r}')
required = {
    manifest,
    'merchant-static/index.html',
    'merchant-static/api/platform/config.js',
    'merchant-static/assets/index-DSKNRzhC.js',
    'merchant-static/assets/index-D8auoz7u.css',
}
if not required.issubset(seen):
    raise SystemExit(f'archive missing required members: {sorted(required - seen)}')
PY

STAGE_DIR="$(mktemp -d "${RELEASES_ROOT}/.merchant-stage-${TS}.XXXXXX")"
tar --no-same-owner --no-same-permissions -xzf "$ARCHIVE_PATH" -C "$STAGE_DIR"
[[ -d "$STAGE_DIR/merchant-static" && -f "$STAGE_DIR/merchant-static/index.html" ]] || { echo 'ERROR: extracted Merchant static root is incomplete.' >&2; exit 1; }
[[ -f "$STAGE_DIR/MERCHANT-MANIFEST.sha256" ]] || { echo 'ERROR: scoped Merchant manifest missing.' >&2; exit 1; }
if find "$STAGE_DIR/merchant-static" -type l -print -quit | grep -q .; then
  echo 'ERROR: symlinks are not permitted in the Merchant static payload.' >&2
  exit 1
fi
(
  cd "$STAGE_DIR/merchant-static"
  sha256sum --check "$STAGE_DIR/MERCHANT-MANIFEST.sha256"
)
python3 - "$STAGE_DIR/merchant-static" "$STAGE_DIR/MERCHANT-MANIFEST.sha256" <<'PY'
import pathlib, sys
root = pathlib.Path(sys.argv[1])
manifest = pathlib.Path(sys.argv[2])
listed = set()
for line in manifest.read_text().splitlines():
    if len(line) < 67 or line[64:66] != '  ':
        raise SystemExit('invalid manifest line')
    rel = line[66:]
    p = pathlib.PurePosixPath(rel)
    if p.is_absolute() or any(part in ('', '.', '..') for part in p.parts):
        raise SystemExit(f'unsafe manifest path: {rel!r}')
    listed.add(rel)
actual = {p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file()}
if listed != actual:
    raise SystemExit(f'manifest file set mismatch: missing={sorted(actual-listed)} extra={sorted(listed-actual)}')
if len(listed) != 12:
    raise SystemExit(f'unexpected Merchant static file count: {len(listed)}')
PY
[[ "$(sha256sum "$STAGE_DIR/merchant-static/assets/index-DSKNRzhC.js" | awk '{print $1}')" == "$EXPECTED_JS_SHA256" ]] || { echo 'ERROR: candidate JS SHA-256 mismatch.' >&2; exit 1; }
grep -Fq "$EXPECTED_JS_PATH" "$STAGE_DIR/merchant-static/index.html" || { echo 'ERROR: candidate HTML does not reference the approved JS asset.' >&2; exit 1; }
python3 - "$STAGE_DIR/merchant-static/assets/index-DSKNRzhC.js" <<'PY'
import pathlib, sys
text = pathlib.Path(sys.argv[1]).read_text(errors='replace')
required = ['휴대폰 본인확인이 필요합니다', 'phoneIdentity.begin', 'phoneIdentity.complete', '사업자 정보 입력', '사업자등록번호', '쿠폰을 만들고 관리']
missing = [item for item in required if item not in text]
if missing:
    raise SystemExit(f'candidate bundle is missing required workflow copy/contracts: {missing}')
PY

mkdir -p "$NEW_RELEASE/www"
CREATED_RELEASE=1
mv "$STAGE_DIR/merchant-static" "$NEW_RELEASE/www/business"
mv "$STAGE_DIR/MERCHANT-MANIFEST.sha256" "$NEW_RELEASE/MERCHANT-MANIFEST.sha256"
STAGE_DIR=''
chmod -R u+rwX,go+rX "$NEW_RELEASE"

# Atomically switch only the Merchant static root and restart only its static-file service.
LINK_TMP="${APP_ROOT}/.merchant-current.new.${TS}.$$"
ln -s "$NEW_RELEASE/www/business" "$LINK_TMP"
mv -Tf "$LINK_TMP" "$CURRENT_LINK"
LINK_TMP=''
SWITCHED=1
[[ "$(realpath "$CURRENT_LINK")" == "$NEW_RELEASE/www/business" ]] || { echo 'ERROR: active symlink does not resolve to the new release.' >&2; exit 1; }
systemctl restart "$STATIC_SERVICE"
systemctl is-active --quiet "$STATIC_SERVICE" || { echo "ERROR: $STATIC_SERVICE did not become active after restart." >&2; exit 1; }

# Verify public HTML and exact current hashed JS bytes, not only the release symlink.
VERIFY_DIR="$(mktemp -d /tmp/merchant-release-check.XXXXXX)"
PAGE_OK=0
for attempt in 1 2 3 4 5 6; do
  if curl --fail --silent --show-error --location --connect-timeout 8 --max-time 25 \
      -H 'Cache-Control: no-cache' -H 'Pragma: no-cache' \
      "${PUBLIC_ORIGIN}/?__release_verify=${TS}" -o "$VERIFY_DIR/index.html" \
      && grep -Fq "$EXPECTED_JS_PATH" "$VERIFY_DIR/index.html"; then
    PAGE_OK=1
    break
  fi
  sleep 5
done
(( PAGE_OK == 1 )) || { echo 'ERROR: public HTML did not reference the approved Merchant bundle.' >&2; exit 1; }
curl --fail --silent --show-error --location --connect-timeout 8 --max-time 30 \
  -H 'Cache-Control: no-cache' -H 'Pragma: no-cache' \
  "${PUBLIC_ORIGIN}${EXPECTED_JS_PATH}?__release_verify=${TS}" -o "$VERIFY_DIR/approved.js"
PUBLIC_JS_SHA256="$(sha256sum "$VERIFY_DIR/approved.js" | awk '{print $1}')"
[[ "$PUBLIC_JS_SHA256" == "$EXPECTED_JS_SHA256" ]] || { echo "ERROR: public JS hash mismatch: $PUBLIC_JS_SHA256" >&2; exit 1; }

SUCCESS=1
printf 'DEPLOY=OK\nrelease=%s\nactive_target=%s\npublic_html=verified\npublic_js=%s\npublic_js_sha256=%s\nrollback_backup=%s\n' \
  "$NEW_RELEASE_NAME" "$NEW_RELEASE/www/business" "$EXPECTED_JS_PATH" "$PUBLIC_JS_SHA256" "$BACKUP_DIR"
printf 'SERVICE_RESTART=%s active\n' "$STATIC_SERVICE"
echo 'Only the Merchant static root and its static-site service are changed; Core/Admin APIs, 3101, DB, PIN, api.env, and Nginx are not touched.'
