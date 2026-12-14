#!/usr/bin/env bash
set -Eeuo pipefail

ZIP="${1:-$HOME/tinkerbell/sobija.zip}"
ROOT="/var/www/tinkerbell"
WEB="$ROOT/consumer"
STAMP="$(date +%Y%m%d-%H%M%S)"
STAGE="$HOME/tinkerbell/.sobija-stage.$STAMP"
LOCAL="$HOME/tinkerbell/consumer"
LOCAL_NEW="$HOME/tinkerbell/consumer.new.$STAMP"
LOCAL_BACKUP="$HOME/tinkerbell/consumer.backup.$STAMP"
WEB_NEW="$ROOT/consumer.new.$STAMP"
WEB_BACKUP="$ROOT/consumer.backup.$STAMP"

fail() { printf '중단: %s\n' "$*" >&2; exit 1; }
rollback_web() {
  if sudo test -d "$WEB_BACKUP"; then
    sudo rm -rf -- "$WEB"
    sudo mv -- "$WEB_BACKUP" "$WEB"
    sudo systemctl reload nginx || true
  fi
}

[[ -s "$ZIP" ]] || fail "ZIP 파일이 없습니다: $ZIP"
sudo test -d "$WEB" || fail "기존 Nginx Consumer 경로가 없습니다: $WEB"
command -v unzip >/dev/null || fail "unzip 명령을 찾을 수 없습니다."
command -v sha256sum >/dev/null || fail "sha256sum 명령을 찾을 수 없습니다."

mkdir -p "$STAGE"
unzip -tq "$ZIP" >/dev/null || fail "ZIP 무결성 검증 실패"
unzip -q "$ZIP" -d "$STAGE"
[[ -s "$STAGE/checksums.sha256" ]] || fail "checksums.sha256가 없습니다."
(cd "$STAGE" && sha256sum -c checksums.sha256)
SRC="$STAGE/consumer"
[[ -s "$SRC/index.html" ]] || fail "consumer/index.html이 없습니다."
JS_REF="$(grep -oE 'src=\"/assets/[^\"]+\.js\"' "$SRC/index.html" | head -n 1 | cut -d '"' -f 2)"
CSS_REF="$(grep -oE 'href=\"/assets/[^\"]+\.css\"' "$SRC/index.html" | head -n 1 | cut -d '"' -f 2)"
[[ -n "$JS_REF" && -s "$SRC$JS_REF" ]] || fail "Consumer JavaScript 파일을 찾지 못했습니다."
[[ -n "$CSS_REF" && -s "$SRC$CSS_REF" ]] || fail "Consumer CSS 파일을 찾지 못했습니다."
[[ -s "$SRC/manifest.webmanifest" ]] || fail "Consumer PWA manifest가 없습니다."
[[ -s "$SRC/service-worker.js" ]] || fail "Consumer Service Worker 파일이 없습니다."
for PWA_FILE in /favicon.ico /icons/tinkerbell-consumer-32.png /icons/tinkerbell-consumer-180.png /icons/tinkerbell-consumer-192.png /icons/tinkerbell-consumer-512.png; do
  [[ -s "$SRC$PWA_FILE" ]] || fail "Consumer PWA 아이콘 파일이 없습니다: $PWA_FILE"
done
python3 - "$SRC" <<'PY' || fail "Consumer PWA manifest 또는 Service Worker 검사가 실패했습니다."
import json
from pathlib import Path
import sys
root = Path(sys.argv[1])
manifest = json.loads((root / "manifest.webmanifest").read_text(encoding="utf-8"))
expected = {"name": "팅커벨", "short_name": "팅커벨", "start_url": "/", "display": "standalone"}
if any(manifest.get(key) != value for key, value in expected.items()):
    raise SystemExit("manifest identity/start/display mismatch")
icons = {icon.get("src"): icon.get("sizes") for icon in manifest.get("icons", [])}
if icons.get("/icons/tinkerbell-consumer-192.png") != "192x192":
    raise SystemExit("192x192 manifest icon missing")
if icons.get("/icons/tinkerbell-consumer-512.png") != "512x512":
    raise SystemExit("512x512 manifest icon missing")
sw = (root / "service-worker.js").read_text(encoding="utf-8")
if 'url.pathname === "/api" || url.pathname.startsWith("/api/")' not in sw:
    raise SystemExit("service worker must bypass API responses")
PY
grep -qF 'href="/favicon.ico"' "$SRC/index.html" || fail "Consumer favicon 링크가 없습니다."
grep -qF 'href="/icons/tinkerbell-consumer-180.png"' "$SRC/index.html" || fail "Consumer Apple touch icon 링크가 없습니다."
grep -qF 'href="/icons/tinkerbell-consumer-32.png"' "$SRC/index.html" || fail "Consumer 32px favicon 링크가 없습니다."
grep -qF '홈 화면에 추가하고 편하게 쿠폰 받기' "$SRC"/assets/*.js || fail "Consumer 자동 PWA 설치 배너가 없습니다."
grep -qF '바로 설치하기' "$SRC"/assets/*.js || fail "Consumer 자동 설치 배너의 설치 버튼이 없습니다."
grep -qF 'beforeinstallprompt' "$SRC"/assets/*.js || fail "Consumer beforeinstallprompt 연결이 없습니다."
for PWA_TEXT in 'tinkerbell_pwa_install_dismissed_at_v2' '600*1e3' 'pwa_installed' 'appinstalled' '(display-mode: standalone)' 'standalone===!0' 'userChoice' 'Safari 하단의 공유 메뉴에서 홈 화면에 추가할 수 있습니다.'; do
  grep -qF "$PWA_TEXT" "$SRC"/assets/*.js || fail "Consumer PWA 설치·10분 쿨다운·설치자 차단 항목이 없습니다: $PWA_TEXT"
done
if grep -qF '오늘 그만보기' "$SRC"/assets/*.js; then fail "구형 당일 숨김 PWA 배너가 새 빌드에 남아 있습니다."; fi
for KAKAO_TEXT in 'kakao_js_sdk/2.8.4/kakao.min.js' 'sha384-BGX7Wb16GmRFagri4bLJV2DgipVZaU2AI812GZtHtHzzDQJnfHasDXN5houxv45w' 'isInitialized' 'sendDefault' 'd4c8750dce386e9617952040772cfb7f' 'gift_coupon_id' '선물 쿠폰 받기' '동네 단골 매장의 특별 할인 쿠폰이 도착했습니다. 지금 홈 화면에 추가하고 사용해 보세요!' '선물 링크가 복사되었습니다' 'kakaotalk://web/openExternal?url=' 'intent://' 'S.browser_fallback_url=' 'Safari에서 페이지가 열리지 않으면 현재 주소를 복사해 Safari 주소창에 붙여넣으세요.' 'Safari에서 열기'; do
  grep -qF "$KAKAO_TEXT" "$SRC"/assets/*.js || fail "Consumer Kakao SDK 선물 공유·외부 브라우저 연계 항목이 없습니다: $KAKAO_TEXT"
done
for INVENTORY_MARKER in 'totalQuantity' '선착순 ' '매 남음'; do
  grep -qF "$INVENTORY_MARKER" "$SRC"/assets/*.js || fail "Consumer 쿠폰 총량/잔여 매수 표시가 없습니다: $INVENTORY_MARKER"
done
python3 - "$SRC$CSS_REF" <<'PY' || fail "Consumer 홈 카드·디자인 시스템 CSS 검사가 실패했습니다."
import re, sys
from pathlib import Path
css = re.sub(r"\s+", "", Path(sys.argv[1]).read_text(encoding="utf-8", errors="replace"))
required = {
    "uniform_coupon_rows": "min-height:112px!important",
    "uniform_coupon_padding": "padding:14px16px!important",
    "fixed_coupon_thumbnail": "width:84px!important;min-width:84px!important;max-width:84px!important;height:84px!important",
    "inventory_row": ".coupon-inventory-row",
    "issued_quantity": ".coupon-issued-quantity",
    "remaining_quantity": ".coupon-remaining-quantity",
    "nonshrinking_action": ".coupon-card-action-slot",
    "equal_sort_tabs": "grid-template-columns:repeat(4,minmax(0,1fr))!important",
    "touch_chips": "min-height:36px!important",
    "action_height": "height:38px!important",
    "minimum_type": "--consumer-text-min:14px",
    "banner_radius": "--consumer-radius-card-large:14px",
}
missing = [name for name, marker in required.items() if marker not in css]
if missing:
    raise SystemExit("Consumer design CSS missing: " + ",".join(missing))
PY
if grep -qF '원소유자 쿠폰은 선물 후 비활성화됩니다' "$SRC"/assets/*.js; then fail "구형 미작동 선물 안내 코드가 새 빌드에 남아 있습니다."; fi
grep -qF 'service-worker.js' "$SRC"/assets/*.js || fail "Consumer Service Worker 등록 코드가 없습니다."
if grep -Eq 'projectnoonnu/2408-2|KarrotSans-(Regular|Medium|Bold)\.woff2' "$SRC$CSS_REF"; then
  fail "오류가 확인된 글꼴 URL이 정적 빌드에 남아 있습니다."
fi
if ! grep -qF '/api/trpc' "$SRC"/assets/*.js; then
  fail "중앙 API same-origin 경로가 Consumer 빌드에 없습니다."
fi
if grep -Eq '3104-[a-z0-9-]+\.[a-z0-9-]+\.manus\.computer|localhost:3104|8328-ikt8ie0jsuzqbbnybz1c5' "$SRC"/assets/*.js; then
  fail "Preview 전용 주소가 포함되어 있어 적용하지 않습니다."
fi
for REQUIRED_TEXT in 'navigator.permissions' 'navigator.geolocation' 'watchPosition' '현재 ' '에 위치합니다' 'community-circle-category-row' 'community-sub-tabs' 'community-main-tabs' '반려견 산책' '골프' '카페' '식당·맛집' '카페·디저트' '운동·헬스' '뷰티·미용' '생활·편의' '병원·약국' '동네모임' '밥·술 번개' '육아·가족' '동네생활' '산본1동' '수정하기' '저장하기'; do
  grep -qF "$REQUIRED_TEXT" "$SRC"/assets/*.js || fail "최신 Consumer 위치·커뮤니티 항목이 없습니다: $REQUIRED_TEXT"
done
for LEGACY_LOCATION_KEY in 'dangam_detected_device_dong_v1' 'dangam_automatic_location_attempted_v1'; do
  if grep -qF "$LEGACY_LOCATION_KEY" "$SRC"/assets/*.js; then
    fail "이전 위치 캐시가 새 Consumer 빌드에 남아 있습니다: $LEGACY_LOCATION_KEY"
  fi
done
for REVIEW_TEXT in 'coupon-review-shortcut' '리뷰 작성하기' '리뷰 보기 및 작성 안내' '우리 동네 단골들의 평가' '리뷰 작성 및 피드' '리뷰 등록' '아직 등록된 리뷰가 없습니다.' '매장에서 쿠폰 사용 완료 후 작성하실 수 있습니다'; do
  grep -qF "$REVIEW_TEXT" "$SRC"/assets/*.js || fail "Consumer 상세 리뷰 UI가 없습니다: $REVIEW_TEXT"
done
if grep -qF '위치를 허용하겠습니까' "$SRC"/assets/*.js; then
  fail "Consumer 앱에 금지된 위치 권한 확인 문구가 포함되어 있습니다."
fi
grep -qF '.community-story-image img' "$SRC$CSS_REF" || fail "원형 Consumer 커뮤니티 썸네일 스타일이 없습니다."
grep -qF 'border-radius:50%' "$SRC$CSS_REF" || fail "원형 Consumer 커뮤니티 썸네일 반경이 없습니다."
python3 - "$SRC$CSS_REF" <<'PY' || fail "홈 쿠폰 썸네일이 84x84px/10px 규격이 아닙니다."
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
    raise SystemExit("expected Home coupon thumb selector is missing")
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
flex = re.sub(r"\s+", " ", declarations.get("flex", "").strip())
if flex != "0 0 84px!important":
    missing.append("flex")
if missing:
    raise SystemExit("incorrect final thumbnail declarations: " + ",".join(missing))
PY
python3 - "$SRC$CSS_REF" <<'PY' || fail "현재 홈 쿠폰 카테고리·정렬 폰트 규격이 없습니다."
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
    raise SystemExit("missing category/sort font rules: " + ",".join(missing))
PY
for REQUIRED_CSS_MARKER in \
  'padding:16px 16px 24px!important' \
  'position:fixed!important' 'z-index:9999!important' \
  'height:52px!important' 'border-radius:12px!important' \
  'height:36px!important' 'border-radius:20px!important' \
  'border-top:1px solid #f0f0f0!important' \
  'background:#f0f0f0!important' 'color:#aaa!important'; do
  grep -qF "$REQUIRED_CSS_MARKER" "$SRC$CSS_REF" || fail "모임 개설 폼 고정 CTA/CSS 규격 누락: $REQUIRED_CSS_MARKER"
done
python3 - "$SRC$CSS_REF" <<'PY' || fail "모임 개설 전체화면/스크롤/고정 하단 액션 규격이 없습니다."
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
    raise SystemExit("누락된 모임 전체화면 규격: " + ",".join(missing))
print("MEETING_CREATE_FULL_FRAME_DOCKED_CTA=OK")
print("MEETING_PWA_BANNER_CLEARANCE=MODAL_ONLY_OK")
PY
if grep -qF '바로가기 추가 / 앱 설치' "$SRC"/assets/*.js; then
  fail "제거 요청된 마이페이지 앱 설치 메뉴가 배포 패키지에 남아 있습니다."
fi
if grep -qF 'my-profile-pwa-entry' "$SRC"/assets/*.css; then
  fail "제거 요청된 마이페이지 앱 설치 카드 스타일이 배포 패키지에 남아 있습니다."
fi

HEALTH="$(curl -fsS --max-time 15 https://tkb.ai.kr/api/health)" || fail "중앙 API health 확인에 실패했습니다."
printf '%s' "$HEALTH" | python3 -c 'import json,sys; sys.exit(0 if json.load(sys.stdin).get("status") == "ok" else 1)' || fail "중앙 API가 ok 상태가 아닙니다."
sudo nginx -t || fail "현재 Nginx 설정 검사가 실패했습니다. 파일을 바꾸지 않았습니다."

mkdir -p "$LOCAL_NEW"
cp -a "$SRC/." "$LOCAL_NEW/"
if [[ -e "$LOCAL" ]]; then mv -- "$LOCAL" "$LOCAL_BACKUP"; fi
mv -- "$LOCAL_NEW" "$LOCAL"
sudo install -d -m 0755 "$WEB_NEW"
sudo cp -a "$LOCAL/." "$WEB_NEW/"
sudo find "$WEB_NEW" -type d -exec chmod 0755 {} +
sudo find "$WEB_NEW" -type f -exec chmod 0644 {} +
sudo mv -- "$WEB" "$WEB_BACKUP"
if ! sudo mv -- "$WEB_NEW" "$WEB"; then
  sudo mv -- "$WEB_BACKUP" "$WEB"
  fail "Consumer 웹 교체 실패; 기존 파일을 복구했습니다."
fi
if ! sudo nginx -t; then
  rollback_web
  fail "교체 후 Nginx 검사 실패; 백업에서 복구했습니다."
fi
if ! sudo systemctl reload nginx; then
  rollback_web
  fail "Nginx 반영 실패; 백업에서 복구했습니다."
fi
verify_published_file() {
  local url="$1" source_file="$2" remote_file expected_hash actual_hash
  remote_file="$(mktemp "$STAGE/public-check.XXXXXX")"
  if ! curl -fsS --max-time 20 -H 'Cache-Control: no-cache, no-store' -H 'Pragma: no-cache' -o "$remote_file" "https://tkb.ai.kr$url"; then
    rm -f -- "$remote_file"
    return 1
  fi
  expected_hash="$(sha256sum "$source_file" | awk '{print $1}')"
  actual_hash="$(sha256sum "$remote_file" | awk '{print $1}')"
  rm -f -- "$remote_file"
  [[ "$actual_hash" == "$expected_hash" ]]
}
if ! verify_published_file / "$SRC/index.html"; then
  rollback_web
  fail "공개 도메인의 index.html이 Consumer ZIP과 일치하지 않습니다; 이전 웹을 복구했습니다."
fi
for PUBLISHED_URL in "$JS_REF" "$CSS_REF" /manifest.webmanifest /service-worker.js /favicon.ico /icons/tinkerbell-consumer-32.png /icons/tinkerbell-consumer-180.png /icons/tinkerbell-consumer-192.png /icons/tinkerbell-consumer-512.png; do
  if ! verify_published_file "$PUBLISHED_URL" "$SRC$PUBLISHED_URL"; then
    rollback_web
    fail "공개 응답이 Consumer ZIP 파일과 다릅니다: $PUBLISHED_URL; 이전 웹을 복구했습니다."
  fi
  printf 'PUBLISHED_FILE_MATCH=%s\n' "$PUBLISHED_URL"
done
FINAL_HEALTH="$(curl -fsS --max-time 15 https://tkb.ai.kr/api/health)" || {
  rollback_web
  fail "배포 후 중앙 API health 확인 실패; 백업에서 복구했습니다."
}
printf '%s' "$FINAL_HEALTH" | python3 -c 'import json,sys; sys.exit(0 if json.load(sys.stdin).get("status") == "ok" else 1)' || {
  rollback_web
  fail "배포 후 중앙 API가 ok 상태가 아니어서 백업에서 복구했습니다."
}

printf 'CONSUMER_HOME_BACKUP=%s\n' "$LOCAL_BACKUP"
printf 'CONSUMER_WEB_BACKUP=%s\n' "$WEB_BACKUP"
printf 'CONSUMER_UPDATE=OK\n'
printf 'API_HEALTH=%s\n' "$FINAL_HEALTH"
rm -rf -- "$STAGE"
