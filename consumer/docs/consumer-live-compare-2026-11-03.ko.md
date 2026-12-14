# 소비자 앱 원본·운영 도메인 비교 및 수정 기록

확인 기준일: 2026-11-04 (KST)

## 범위와 운영 기준

대상은 운영 [tkb.ai.kr](https://tkb.ai.kr/)과 원본 Consumer 앱 `consumer/client/`, 정적 빌드 `consumer/dist/public/`입니다. 변경 범위는 Consumer 앱만입니다. 사업자·관리자 앱, 중앙 API/DB, Nginx 설정 및 성인/학생 테스트 진입 화면은 변경하지 않았습니다.

2026-11-04 00:57경 PWA 아이콘·manifest·Service Worker·설치 액션을 포함한 ZIP, 01:14경 84px 홈 쿠폰 카드 스타일 ZIP(SHA-256 `78c17a2851e5ca2bef5d48292ee98eb685346f3ffd9bf51a8eccd2a220ef8d5a`)이 각각 외부에 적용됐습니다. 사용자의 설치 로그는 `PUBLISHED_FILE_MATCH`, `CONSUMER_UPDATE=OK`, API health `ok`를 기록했고 공개 자산 본문이 빌드와 일치했습니다. 최신 적용 이전 백업은 `/home/ubuntu/tinkerbell/consumer.backup.20261104-011444`, `/var/www/tinkerbell/consumer.backup.20261104-011444`입니다.

## Consumer UI 및 동작 수정

- **글꼴:** 잘못된 원격 KarrotSans `@font-face` 3개를 제거하고 기존 폰트 스택·자간·렌더링 설정을 유지했습니다.
- **프로필:** 하단 액션을 한 줄 5:5 `[수정하기]` 아웃라인과 주황색 `[저장하기]`로 구성했습니다. 수정하기는 닉네임에 포커스를 주고 사진 변경을 활성화하며, 저장하기는 기존 API 또는 Preview/Mock 로컬 저장과 완료 알림을 사용합니다. 가입 완료 흐름은 유지했습니다.
- **동네 모임:** 더미 광고·동네 소식·샘플 소개·큰 참여 버튼을 제거했습니다. 상단 탭 → 반려견 산책·골프·카페 등 원형 썸네일 → `[홈 | 참여 | 내 모임]` → `[동네모임 | 밥·술 번개 | 운동·취미 | 육아·가족 | 동네생활]` → 모임 목록과 `[+ 모임 만들기]` 순서로 복구했습니다.
- **위치:** 저장 동네를 먼저 표시하고 최초 진입에서만 위치를 요청합니다. 이미 권한이 허용된 재진입에는 한 번 조용히 확인합니다. 같은 동네는 유지하고 바뀌면 피드를 갱신한 뒤 1.5초 토스트를 표시합니다. 권한 미허용·오류 시 저장 동네를 유지하며 반복 위치 요청은 하지 않습니다.
- **홈 쿠폰 피드:** 홈 피드에만 84×84px 정사각형 썸네일, 10px radius, `object-fit: cover`를 적용했습니다. 위치명 16px Semi-Bold, 카테고리·정렬 13.5px, 상호 12px, 제목 15px Semi-Bold, 최종가 16px Bold, 할인율 14px Bold, 정가 12px, 버튼 13px Semi-Bold입니다. 제목은 한 줄 ellipsis, D-Day·쿠폰 버튼은 축소되지 않습니다. 다른 쿠폰 카드의 80px 규격과 108px 홈 행 높이는 유지했습니다.
- **PWA 아이콘·기본 설치 액션:** 사용자가 제공한 이미지를 비생성 방식으로 32×32, 180×180, 192×192, 512×512 PNG 및 favicon으로 변환했습니다. manifest의 앱 이름·시작 URL·standalone 표시를 맞추고, Consumer Service Worker는 앱 셸·정적 파일만 처리하며 API·외부 출처는 캐시하지 않습니다. `[내 정보]`의 설치 액션은 브라우저 설치 prompt를 연결합니다.
- **자동 PWA 설치 배너:** `beforeinstallprompt` 이벤트를 가로채 보관하고 브라우저 기본 미니 안내를 억제합니다. 이벤트가 제공된 경우 앱 진입 2.5초 뒤 공식 아이콘, `홈 화면에 추가하고 편하게 쿠폰 받기`, `[바로 설치하기]`가 있는 하단 배너를 띄웁니다. 버튼은 보관한 `prompt()`를 호출합니다. 설치 수락/standalone 환경에서는 영구 숨김, X 및 `[오늘 그만보기]`는 현지 날짜 기준 당일 숨김입니다. 설치 이벤트가 React 구독보다 먼저 도착하는 경합을 막기 위해 구독 직후 상태를 재조회합니다. 렌더링은 Consumer 경로에서만 하고 `/admin`, `/merchant` 프리뷰는 제외합니다.

## 검증 및 산출물

Consumer focused 회귀 테스트 **24/24 통과**(쿠폰 카드 5, 홈 피드 9, PWA install 6, PWA static contract 4), `pnpm exec vite build --config consumer/vite.config.ts` 성공. ZIP 내부 checksums, Consumer 정적 파일 범위, manifest, 32/180/192/512px 아이콘, 서비스 워커 구문, 배너 문구·CSS, 설치 스크립트 구문을 확인했습니다. 최신 ZIP은 Consumer 정적 파일 222개, 설치 스크립트와 체크섬 목록을 포함한 총 224개 파일이며 사업자·관리자·백엔드 파일은 없습니다.

전체 저장소 `tsc --noEmit`은 이 Consumer 변경 파일이 아닌 곳에서 24개 오류를 반환했습니다. 13개는 기존 관리자 `client/src/pages/Production*` 파일의 implicit-any 진단, 11개는 삭제된 `merchant/server` 또는 `merchant/drizzle` 모듈 import 해석 실패입니다. 새 PWA 배너·Consumer 변경 파일 진단은 없습니다. Consumer 정적 build와 focused tests는 성공했습니다.

최신 자동 배너 패키지 [sobija.zip](/home/ubuntu/tinkops-deliverables/sobija.zip)의 SHA-256은 `62bc012a6b117ede98b3d01a3906b1cf786e051546e1b16c99bd31526b602bbb`입니다. 빌드 asset은 `index-DLmkKIua.js`, `index-Dq_b_-jD.css`입니다. [install-sobija.sh](/home/ubuntu/tinkops-deliverables/install-sobija.sh)는 배너 문자열과 PWA 파일을 검사하고 적용 뒤 공개 파일 본문을 ZIP과 바이트 단위로 대조하며 불일치 시 이전 Consumer 웹을 복원합니다.

## 현재 외부 적용 상태

사용자가 2026-11-04 02:25경 새 Kakao/PWA Consumer 패키지를 외부 서버에 적용했습니다. 제공한 로그에는 `PUBLISHED_FILE_MATCH=/icons/tinkerbell-consumer-512.png`, `CONSUMER_UPDATE=OK`, `API_HEALTH={"status":"ok"}`가 기록됐습니다. 설치 스크립트는 ZIP과 공개 정적 파일 본문을 비교한 뒤 `CONSUMER_UPDATE=OK`를 출력합니다. 적용 백업은 `/home/ubuntu/tinkerbell/consumer.backup.20261104-022522`, `/var/www/tinkerbell/consumer.backup.20261104-022522`입니다. 서버에 기록된 ZIP SHA-256은 제공되지 않아 문서의 로컬 빌드 hash와 서버 업로드 hash가 동일하다는 별도 비교는 하지 않았습니다.

실제 배너 노출과 설치 확인창은 브라우저가 `beforeinstallprompt` 이벤트를 제공해야 하므로 eligible Chrome/Edge 기기에서 상호작용 확인이 남아 있습니다. 주소창 설치 아이콘은 브라우저가 제어합니다. iOS Safari는 이 이벤트를 제공하지 않으므로 브라우저 공유 메뉴의 홈 화면 추가를 사용합니다.

## 카카오톡 인앱 브라우저 전환

Consumer route에서 User-Agent의 `KAKAOTALK`를 감지한다. Android는 Chrome package를 고정하지 않은 `intent:` 링크를 자동으로 한 번 시도한다. Android 시스템이 기본 브라우저 또는 설치된 처리 앱을 선택하게 하며, 전환 실패·fallback 시 반복 redirect를 막고 재시도와 현재 URL 복사 안내를 보여준다. 현재 path와 query를 intent data에 유지하고, hash는 일회성 query로 전달한 뒤 외부 landing에서 history URL을 복원한다. Chrome 문서상 외부 앱 intent는 사용자 동작 없이 JavaScript로 열 때 차단될 수 있어 자동 시도는 보장되지 않으며, 화면의 명시적 재시도 버튼을 함께 제공한다.[1]

iOS에서는 Safari를 강제로 여는 웹 표준 경로를 보장할 수 없다. KakaoTalk 외부 브라우저 custom URL scheme은 버튼에서 best-effort로 시도하고, 실패 시 URL 복사와 Safari 수동 안내를 제공한다. KakaoTalk forum은 해당 external scheme을 공식 지원 기능으로 보장하지 않는다고 명시한다.[2] `KAKAOTALK` UA 문자열 감지는 Kakao Developers 문서에 따른다.[3]

외부 landing에는 일회성 marker를 붙여 Consumer 설치 배너를 1.8초 뒤 표시한다. `beforeinstallprompt`가 있으면 저장한 prompt를 직접 호출하고, 이벤트가 없으면 Android Chrome·Samsung Internet·iOS Safari별 수동 설치 안내를 표시한다. 이 이벤트는 브라우저별 지원이 제한되므로 항상 제공된다고 가정하지 않는다.[4]

Kakao 전환 helper 및 기존 PWA 회귀 테스트는 **17/17 통과**, Consumer 정적 production build와 installer Bash 구문 검사가 통과했다. 전체 저장소 TypeScript 검사에는 이전부터 있던 Admin/Merchant 파일 참조 오류 등 24건이 있으나, 이번 수정 파일에 진단은 없다. 새 Consumer 전용 [sobija.zip](/home/ubuntu/tinkops-deliverables/sobija.zip) SHA-256은 `7492193d80edb5232925bf437eb9923a8a9d7ea9d20c4faf16a1c3921459bd9e`이며, JS/CSS 파일은 `/assets/index-Cl-ZUahX.js`, `/assets/index-CufUEQcv.css`다. 사용자가 제공한 설치 로그상 패키지 적용이 완료됐다. 남은 것은 Android/iPhone 실제 기기에서 외부 전환과 설치 배너·prompt 또는 수동 안내를 조작 확인하는 일이다.

## Sources

[1]: https://developer.chrome.com/docs/multidevice/android/intents "Android Intents with Chrome"
[2]: https://devtalk.kakao.com/t/topic/143574 "Kakao DevTalk: KakaoTalk in-app external browser support"
[3]: https://developers.kakao.com/docs/en/kakaologin/utilize "Kakao Developers: KakaoTalk in-app browser User-Agent"
[4]: https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeinstallprompt_event "MDN: beforeinstallprompt event"
