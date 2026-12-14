#!/usr/bin/env bash
set -Eeuo pipefail

ZIP="${1:-$HOME/tinkerbell/sobija_live_location.zip}"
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
if grep -qF '바로가기 추가 / 앱 설치' "$SRC"/assets/*.js; then
  fail "제거 요청된 마이페이지 앱 설치 메뉴가 배포 패키지에 남아 있습니다."
fi
if grep -qF 'my-profile-pwa-entry' "$SRC"/assets/*.css; then
  fail "제거 요청된 마이페이지 앱 설치 카드 스타일이 배포 패키지에 남아 있습니다."
fi
for KAKAO_TEXT in 'kakaotalk' 'intent://' 'S.browser_fallback_url=' 'kakaotalk://web/openExternal?url=' 'tkb_open_external' '외부 브라우저로 다시 열기' '현재 주소 복사' 'Safari를 직접 연 뒤 주소창에 붙여넣고 이동하세요.' '설치 방법 보기'; do
  grep -qF "$KAKAO_TEXT" "$SRC"/assets/*.js || fail "Consumer 카카오톡 외부 브라우저 연계 코드가 없습니다: $KAKAO_TEXT"
done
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
grep -qF '.app-frame .coupon-feed .coupon-card>.coupon-thumb' "$SRC$CSS_REF" || fail "홈 쿠폰 84px 썸네일 규격이 없습니다."
grep -qF 'height:84px!important' "$SRC$CSS_REF" || fail "홈 쿠폰 썸네일 높이 84px 규격이 없습니다."
grep -qF 'border-radius:10px!important' "$SRC$CSS_REF" || fail "홈 쿠폰 썸네일 모서리 규격이 없습니다."
grep -qF 'font-size:13.5px!important' "$SRC$CSS_REF" || fail "홈 쿠폰 카테고리·정렬 폰트 규격이 없습니다."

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
