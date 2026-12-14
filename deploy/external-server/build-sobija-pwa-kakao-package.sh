#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
OUT_DIR="${1:-/home/ubuntu/tinkops-deliverables}"
ZIP_NAME="sobija.zip"
SRC="$ROOT/consumer/dist/public"
STAMP="$(date +%Y%m%d-%H%M%S)"
STAGE="$(mktemp -d "${TMPDIR:-/tmp}/sobija-pwa-kakao.XXXXXX")"
OUT="$OUT_DIR/$ZIP_NAME"
OUT_TMP="$OUT_DIR/.${ZIP_NAME}.tmp.$STAMP"
trap 'rm -rf -- "$STAGE"; rm -f -- "$OUT_TMP"' EXIT

command -v pnpm >/dev/null || { echo "pnpm을 찾을 수 없습니다." >&2; exit 1; }
command -v zip >/dev/null || { echo "zip을 찾을 수 없습니다." >&2; exit 1; }
command -v unzip >/dev/null || { echo "unzip을 찾을 수 없습니다." >&2; exit 1; }
command -v sha256sum >/dev/null || { echo "sha256sum을 찾을 수 없습니다." >&2; exit 1; }

pnpm --dir "$ROOT/consumer" run check
printf 'TYPECHECK=OK\n'
TEST_LOG="$STAGE/consumer-focused-tests.log"
if ! pnpm --dir "$ROOT/consumer" exec vitest run \
  client/src/lib/kakao-gift-share.test.ts \
  client/src/lib/pwa-install.test.ts \
  client/src/lib/coupon-download-action.test.ts \
  client/src/lib/pwa-static-contract.test.ts \
  client/src/lib/pwa-install-action.test.ts \
  client/src/lib/meeting-card-layout.test.ts \
  client/src/lib/meeting-custom-create.test.ts \
  client/src/lib/coupon-card-layout.test.ts \
  client/src/lib/coupon-card-size-consistency.test.ts \
  client/src/lib/coupon-inventory-labels.test.ts \
  client/src/lib/home-coupon-sorting.test.ts \
  client/src/lib/dangam-coupons/consumer/sharedConsumerBridge.test.ts >"$TEST_LOG" 2>&1; then
  cat "$TEST_LOG" >&2
  exit 1
fi
cat "$TEST_LOG"
TEST_TOTAL="$(sed -nE 's/.*Tests[[:space:]]+([0-9]+)[[:space:]]+passed.*/\1/p' "$TEST_LOG" | tail -n 1)"
[[ -n "$TEST_TOTAL" ]] || { echo "Vitest 총 통과 수를 읽지 못했습니다." >&2; exit 1; }
printf 'FOCUSED_TESTS=%s_PASSED\n' "$TEST_TOTAL"
pnpm --dir "$ROOT/consumer" run build
printf 'PRODUCTION_BUILD=OK\n'

[[ -s "$SRC/index.html" ]] || { echo "Consumer 빌드 결과가 없습니다: $SRC/index.html" >&2; exit 1; }
JS_REF="$(grep -oE 'src=\"/assets/[^\"]+\.js\"' "$SRC/index.html" | head -n 1 | cut -d '"' -f 2)"
[[ -n "$JS_REF" && -s "$SRC$JS_REF" ]] || { echo "Consumer JavaScript bundle을 찾지 못했습니다." >&2; exit 1; }
CSS_REF="$(grep -oE 'href=\"/assets/[^\"]+\.css\"' "$SRC/index.html" | head -n 1 | cut -d '"' -f 2)"
[[ -n "$CSS_REF" && -s "$SRC$CSS_REF" ]] || { echo "Consumer CSS bundle을 찾지 못했습니다." >&2; exit 1; }
python3 - "$SRC$CSS_REF" <<'PY'
import re, sys
from pathlib import Path
css = re.sub(r"\s+", "", Path(sys.argv[1]).read_text(encoding="utf-8", errors="replace"))
required = {
    "uniform_coupon_row": "min-height:112px!important",
    "coupon_row_padding": "padding:14px16px!important",
    "coupon_thumbnail": "width:84px!important;min-width:84px!important;max-width:84px!important;height:84px!important",
    "coupon_inventory_row": ".coupon-inventory-row",
    "issued_quantity_label": ".coupon-issued-quantity",
    "remaining_quantity_label": ".coupon-remaining-quantity",
    "right_action_slot": ".coupon-card-action-slot",
    "sort_tabs_equal": "grid-template-columns:repeat(4,minmax(0,1fr))!important",
    "chip_touch_height": "min-height:36px!important",
    "coupon_action_height": "height:38px!important",
    "consumer_text_floor": "--consumer-text-min:14px",
    "pwa_banner_radius": "--consumer-radius-card-large:14px",
}
missing = [name for name, marker in required.items() if marker not in css]
if missing:
    raise SystemExit("Consumer global design-system CSS missing: " + ",".join(missing))
print("HOME_DESIGN_SYSTEM_PACKAGE=OK")
PY
for REQUIRED_JS_MARKER in 'totalQuantity' '선착순 ' '매 남음'; do
  grep -qF "$REQUIRED_JS_MARKER" "$SRC"/assets/*.js || {
    echo "Consumer bundle missing authoritative coupon inventory UI: $REQUIRED_JS_MARKER" >&2
    exit 1
  }
done
printf 'COUPON_INVENTORY_API_UI=OK\n'
if grep -Eq 'projectnoonnu/2408-2|KarrotSans-(Regular|Medium|Bold)\.woff2' "$SRC$CSS_REF"; then
  echo "차단된 외부 글꼴 URL이 Consumer CSS에 남아 있습니다." >&2
  exit 1
fi
python3 - "$SRC$CSS_REF" <<'PY'
import re
import sys
from pathlib import Path

css = Path(sys.argv[1]).read_text(encoding="utf-8", errors="replace")
target = re.sub(r"\s+", "", ".app-frame .coupon-feed .coupon-card > .coupon-thumb")
matches = []
for selector, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
    if re.sub(r"\s+", "", selector) == target:
        matches.append(body)
if not matches:
    raise SystemExit("84px Home coupon thumb rule is missing")
declarations = {}
for item in matches[-1].split(";"):
    if ":" in item:
        key, value = item.split(":", 1)
        declarations[key.strip()] = value.strip()
expected = {
    "width": "84px!important",
    "min-width": "84px!important",
    "max-width": "84px!important",
    "height": "84px!important",
    "min-height": "84px!important",
    "max-height": "84px!important",
    "border-radius": "10px!important",
}
missing = [key for key, value in expected.items() if declarations.get(key, "").replace(" ", "") != value]
if re.sub(r"\s+", " ", declarations.get("flex", "").strip()) != "0 0 84px!important":
    missing.append("flex")
if missing:
    raise SystemExit("incorrect final coupon thumb declarations: " + ",".join(missing))
print("HOME_COUPON_THUMB=84x84_RADIUS10_OK")
PY
python3 - "$SRC$CSS_REF" <<'PY'
import re
import sys
from pathlib import Path

css = Path(sys.argv[1]).read_text(encoding="utf-8", errors="replace")
required = {
    ".app-frame .catalog-category-tabs button": "14px",
    ".app-frame .coupon-sort-bar button": "14px",
}
found = {selector: False for selector in required}
for selector_group, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
    selectors = [re.sub(r"\s+", "", item) for item in selector_group.split(",")]
    declarations = {}
    for item in body.split(";"):
        if ":" in item:
            key, value = item.split(":", 1)
            declarations[key.strip()] = value.strip()
    for expected_selector, expected_size in required.items():
        if re.sub(r"\s+", "", expected_selector) in selectors and declarations.get("font-size", "").replace(" ", "").replace("!important", "") == expected_size:
            found[expected_selector] = True
missing = [selector for selector, present in found.items() if not present]
if missing:
    raise SystemExit("missing current coupon font rules: " + ",".join(missing))
print("HOME_COUPON_CATEGORY_SORT_FONTS=14PX_OK")
PY
for REQUIRED_CSS_MARKER in \
  'padding:16px 16px 24px!important' \
  'position:fixed!important' 'z-index:9999!important' \
  'height:52px!important' 'border-radius:12px!important' \
  'height:36px!important' 'border-radius:20px!important' \
  'border-top:1px solid #f0f0f0!important' \
  'background:#f0f0f0!important' 'color:#aaa!important'; do
  grep -qF "$REQUIRED_CSS_MARKER" "$SRC$CSS_REF" || {
    echo "모임 개설 폼 고정 CTA/CSS 규격 누락: $REQUIRED_CSS_MARKER" >&2
    exit 1
  }
done
printf 'MEETING_CREATE_FIXED_CTA=FULL_FRAME_BODY_SCROLL_DOCKED_OK\n'
python3 - "$SRC$CSS_REF" <<'PY'
import re, sys
css = open(sys.argv[1], encoding="utf-8").read()
rules = []
for selector_group, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
    selectors = {re.sub(r"\s+", "", selector) for selector in selector_group.split(",")}
    declarations = {}
    for item in body.split(";"):
        if ":" in item:
            key, value = item.split(":", 1)
            declarations[key.strip()] = re.sub(r"\s+", " ", value.strip()).replace(" !important", "!important").lower()
    rules.append((selectors, declarations))

def has_rule(selector, expected):
    wanted = re.sub(r"\s+", "", selector)
    for selectors, declarations in reversed(rules):
        if wanted in selectors and all(declarations.get(key) == value for key, value in expected.items()):
            return True
    return False

required = {
    "viewport_frame": (".app-frame:has(> .meeting-fullscreen-overlay)", {"height": "100dvh!important", "overflow": "hidden!important"}),
    "opaque_overlay": (".meeting-fullscreen-overlay", {"position": "fixed!important", "z-index": "9999!important", "background": "#fff!important"}),
    "app_frame_fill": (".app-frame > .meeting-fullscreen-overlay", {"position": "absolute!important", "inset": "0!important", "z-index": "9999!important", "width": "100%!important", "height": "100%!important"}),
    "sheet_frame_width": (".app-frame > .meeting-fullscreen-overlay > .meeting-create-sheet", {"box-sizing": "border-box!important", "width": "100%!important", "max-width": "none!important", "overflow": "hidden!important"}),
    "step1_scroll_body": (".meeting-fullscreen-overlay .meeting-create-step1 > .meeting-create-step1-body", {"flex": "auto!important", "min-height": "0!important", "overflow": "hidden auto!important", "padding": "16px 16px 24px!important"}),
    "docked_actions": (".meeting-fullscreen-overlay .meeting-step1-actions", {"position": "relative!important", "flex": "none!important"}),
    "next_button": (".meeting-fullscreen-overlay .meeting-step1-actions .meeting-step1-next", {"height": "52px!important", "border-radius": "12px!important"}),
    "disabled_state": (".meeting-fullscreen-overlay .meeting-step1-actions .meeting-step1-next:disabled", {"background": "#f0f0f0!important", "color": "#aaa!important"}),
    "header_height": (".meeting-fullscreen-overlay .meeting-create-step1-header", {"height": "56px!important", "min-height": "56px!important"}),
    "temporary_pwa_clearance": ("body:has(.meeting-fullscreen-overlay) .consumer-pwa-install-banner", {"display": "none!important"}),
}
missing = [name for name, (selector, expected) in required.items() if not has_rule(selector, expected)]
if missing:
    raise SystemExit("meetup full-screen modal contract is missing: " + ",".join(missing))
print("MEETING_CREATE_FULL_FRAME_DOCKED_CTA=OK")
print("MEETING_PWA_BANNER_CLEARANCE=MODAL_ONLY_OK")
PY
if grep -qF '바로가기 추가 / 앱 설치' "$SRC"/assets/*.js; then
  echo "제거 요청된 마이페이지 앱 설치 메뉴가 새 번들에 남아 있습니다." >&2
  exit 1
fi
if grep -qF 'my-profile-pwa-entry' "$SRC"/assets/*.css; then
  echo "제거 요청된 마이페이지 앱 설치 카드 스타일이 새 CSS에 남아 있습니다." >&2
  exit 1
fi
for REQUIRED_MARKER in \
  'kakao_js_sdk/2.8.4/kakao.min.js' \
  'sha384-BGX7Wb16GmRFagri4bLJV2DgipVZaU2AI812GZtHtHzzDQJnfHasDXN5houxv45w' \
  'd4c8750dce386e9617952040772cfb7f' \
  'isInitialized' 'sendDefault' 'gift_coupon_id' '선물 쿠폰 받기' \
  '동네 단골 매장의 특별 할인 쿠폰이 도착했습니다. 지금 홈 화면에 추가하고 사용해 보세요!' \
  '선물 링크가 복사되었습니다' 'Safari에서 열기' \
  'Safari에서 페이지가 열리지 않으면 현재 주소를 복사해 Safari 주소창에 붙여넣으세요.' \
  'beforeinstallprompt' '바로 설치하기' '홈 화면에 추가하고 편하게 쿠폰 받기' \
  'tinkerbell_pwa_install_dismissed_at_v2' '600*1e3' 'pwa_installed' 'appinstalled' \
  '(display-mode: standalone)' 'standalone===!0' \
  'Safari 하단의 공유 메뉴에서 홈 화면에 추가할 수 있습니다.' \
  'kakaotalk://web/openExternal?url=' 'intent://' 'S.browser_fallback_url='; do
  grep -qF "$REQUIRED_MARKER" "$SRC"/assets/*.js || {
    echo "필수 PWA/Kakao 번들 표식을 찾지 못했습니다: $REQUIRED_MARKER" >&2
    exit 1
  }
done
if grep -qF '오늘 그만보기' "$SRC"/assets/*.js; then
  echo "구형 당일 숨김 PWA 배너가 새 빌드에 남아 있습니다." >&2
  exit 1
fi
if grep -qF '원소유자 쿠폰은 선물 후 비활성화됩니다' "$SRC"/assets/*.js; then
  echo "구형 미작동 선물 안내 코드가 새 빌드에 남아 있습니다." >&2
  exit 1
fi
for INSTALLER in "$ROOT/deploy/external-server/install-sobija.sh" "$ROOT/deploy/external-server/install-sobija-live-location.sh"; do
  if grep -qF 'Consumer 앱 설치 버튼이 없습니다.' "$INSTALLER"; then
    echo "설치기가 삭제된 마이페이지 메뉴를 필수 설치 버튼으로 잘못 검사합니다: $INSTALLER" >&2
    exit 1
  fi
  grep -qF "'바로 설치하기'" "$INSTALLER" || {
    echo "설치기에 공용 자동 PWA 설치 버튼 검사가 없습니다: $INSTALLER" >&2
    exit 1
  }
  bash -n "$INSTALLER"
done

mkdir -p "$OUT_DIR" "$STAGE/consumer"
cp -a "$SRC/." "$STAGE/consumer/"
install -m 0755 "$ROOT/deploy/external-server/install-sobija.sh" "$STAGE/install-sobija.sh"
install -m 0644 "$ROOT/deploy/external-server/README-Sobija-PWA-Kakao.ko.md" "$STAGE/README-Sobija-PWA-Kakao.ko.md"
(
  cd "$STAGE"
  find consumer -type f -print0 | sort -z | xargs -0 sha256sum > checksums.sha256
  sha256sum install-sobija.sh README-Sobija-PWA-Kakao.ko.md >> checksums.sha256
  sha256sum -c checksums.sha256 >/dev/null
)

if [[ -s "$OUT" ]]; then
  cp -p -- "$OUT" "$OUT_DIR/sobija.previous.$STAMP.zip"
  printf 'PREVIOUS_PACKAGE_BACKUP=%s\n' "$OUT_DIR/sobija.previous.$STAMP.zip"
fi
if [[ -s "$OUT.sha256" ]]; then
  cp -p -- "$OUT.sha256" "$OUT_DIR/sobija.previous.$STAMP.zip.sha256"
  rm -f -- "$OUT.sha256"
fi
(
  cd "$STAGE"
  zip -qr "$OUT_TMP" consumer install-sobija.sh README-Sobija-PWA-Kakao.ko.md checksums.sha256
)
unzip -tq "$OUT_TMP"
mkdir -p "$STAGE/verify"
unzip -q "$OUT_TMP" -d "$STAGE/verify"
(cd "$STAGE/verify" && sha256sum -c checksums.sha256 >/dev/null)
mv -- "$OUT_TMP" "$OUT"

HASH="$(sha256sum "$OUT" | awk '{print $1}')"
printf '%s  %s\n' "$HASH" "$ZIP_NAME" > "$OUT.sha256"
(cd "$OUT_DIR" && sha256sum -c "${ZIP_NAME}.sha256" >/dev/null)
printf 'PACKAGE=%s\n' "$OUT"
printf 'SHA256_FILE=%s\n' "$OUT.sha256"
printf 'SHA256=%s\n' "$HASH"
printf 'PACKAGE_BYTES=%s\n' "$(stat -c '%s' "$OUT")"
printf 'PACKAGE_NAME=%s\n' "$ZIP_NAME"
printf 'INSTALLER_REQUIRES_SIDECAR=NO\n'
