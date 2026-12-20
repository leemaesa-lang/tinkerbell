# 팅커벨 운영 대시보드 — 구현 계획

## 제품 범위 및 동작

소비자 앱과 사업자 앱 사이에 외부 중앙 서버가 아직 없으므로, 이 대시보드의 Node 서버가 **중앙 Mock API 겸 공유 데이터 브리지**로 동작한다. 서버 프로세스 안의 단일 인메모리 스토어를 정본으로 두고, 브라우저에서는 대시보드 표시·필터 상태만 localStorage에 저장한다. 서버 재시작 시 Mock 업무 데이터는 초기화되며 화면과 API 상태에 Mock/휘발성임을 명시한다. 실 결제, 문자 발송, 송금, 사업자 인증 등 외부 부작용은 실행하지 않는다.

소비자 앱의 기존 REST 데이터 계약(`/api/v1/coupons`, 쿠폰 claim/wallet, 이벤트 스트림 등)과 테스트 멤버십 결제·파트너 신청 tRPC 절차를 제공한다. 결제는 Mock 상태만 기록하며 외부 청구는 하지 않는다. 파트너 신청 이벤트에는 개인·연락처·계좌번호 원문을 저장하지 않고 마스킹 값만 보관한다. 사업자 앱에는 별도의 tRPC 브리지 네임스페이스와 문서화된 중앙 REST 계약(`/v1/business/...`)을 제공하며, 모든 어댑터는 동일한 이벤트/업무 저장소를 갱신한다.

사업자 앱의 기존 로컬 tRPC 사용을 깨뜨리지 않도록, 중앙 Mock URL이 설정된 경우에만 지원하는 `business.dashboard.summary`, `business.coupons.*`, `business.bookings.*` 절차를 중앙 tRPC로 분기한다. 통합 Preview의 `?demo=1`은 로그인 없이 모바일 UI를 보여주며, 중앙 URL이 설정되면 신규 쿠폰 발행과 발행 상태 변경은 중앙 tRPC에도 기록한다. 그 밖의 샘플 업무 동작은 로컬 데모에 남고, 이미 중앙에 발행된 쿠폰의 상세 편집은 지원하지 않는다고 UI에서 알린다. 지원하지 않는 기존 절차는 기존 사업자 앱 서버로 유지한다. 소비자 앱은 기존 `VITE_DANGAM_API_URL` 설정을 통해 브리지 REST API를 선택한다. 연결값이 없는 경우 다른 운영 호스트로 몰래 쓰지 않는다. 모든 동작은 테스트용 Mock이며 인증·관리자 권한이나 실서비스 결제/발송을 구현하지 않는다.

## 쿠폰 원본 정보·미디어·마감 데이터 경로

사업자 Preview의 신규 쿠폰 발행 payload에는 선택된 매장의 이름과 읍·면·동/시·군·구에서 만든 짧은 지역명, 쿠폰 설명, 이미지 데이터 URL, IndexedDB에 보관된 영상 바이트와 포스터, 일반 쿠폰 종료일 및 특가 마감시각을 포함한다. 당일 특가는 쿠폰을 만든 KST 날짜를 기준으로 `오늘 마감(1일)` 또는 `내일 마감(2일)` 중 하나와 시각만 선택하며 달력 날짜 입력은 제공하지 않는다. 중앙 Mock은 생성 시각으로 특가 종료일을 확정하고, 선택된 마감 시각에 도달한 특가는 소비자 피드에서 숨기며 새 claim을 거부한다. 중앙 Mock은 이 값을 쿠폰별 스냅샷으로 보관해 한 매장 ID에 여러 이름이 덮어써지는 것을 막는다. 소비자 REST feed와 앱 전용 coupon DTO 및 공유 feed 어댑터 모두 원본 설명·미디어·기간·지역명을 보존한다. 소비자 카드의 지역 표시에는 전체 도로명 주소를 내보내지 않고 짧은 지역명만 넣는다. 기존 쿠폰 미디어 뷰어는 사진·영상을 함께 탐색할 수 있도록 확장하고, 일반 쿠폰 기간은 사업자 종료일, 당일 특가 마감은 “오늘/내일 HH:mm까지”로 표시한다. 이는 in-memory Preview Mock의 지원 범위이며 실제 저장소나 외부 미디어 전송 서비스 연결을 의미하지 않는다.

## 공통 행정구역 데이터 및 선택 UI

사업자 쿠폰 타깃팅에서 이미 사용하는 행정안전부 행정동 코드 데이터(`jscode20260930`, 10자리 코드와 공식 시·도/시·군·구/읍·면·동 이름)를 단일 정본으로 삼는다. 이를 `packages/region-picker` 공유 패키지로 이동해 데이터, 계층 조회·코드/이름 변환·검색 함수, 재사용 가능한 React 지역 선택 컴포넌트와 스코프 CSS를 함께 제공한다. 사업자 앱과 소비자 앱은 데이터 사본을 유지하지 않고 이 동일 패키지를 참조한다.

두 앱의 공통 선택 컴포넌트는 시·도와 시·군·구 dropdown, 읍·면·동 검색, 선택 상태를 표시하는 사각 타일 grid를 동일한 정본·검색 함수로 그린다. 사업자는 전국/전체 구·군/복수 동 타깃 옵션을 유지하고, 소비자는 홈 동네 설정, 동네 검색, 모임 활동지역, 파트너 신청 등 모든 지역 선택 화면에서 같은 component와 검색·선택 동작을 사용한다.

소비자 앱에는 앱 루트의 `RegionProvider`와 `RegionContext`를 두어 선택된 행정동 코드·공식 명칭을 단일 전역 상태로 관리한다. 선택 코드와 이름을 localStorage에 함께 저장해 홈, 카테고리, 검색, 체험단, 커뮤니티/모임, 쿠폰함·상세 등 화면에서 같은 현재 동네를 참조한다. 레거시 이름 전용 값은 계층 컨텍스트가 유일하게 식별되는 경우에만 코드로 이행하고, 동명 중복이나 자유문자 주소는 추측 매핑하지 않는다.

소비자 쿠폰·체험단 피드와 로컬 repository의 지역 조건은 선택한 10자리 행정동 코드와 사업자가 발행한 `targetRegionCodes`를 공통 matcher로 비교한다. 이름 substring 검색은 노출 판정에서 제거한다. global search는 `jscode20260930` 3,628개를 검색해 선택 코드를 context에 기록한다. 쿠폰/매장 카드와 상세 화면은 명시된 `storeRegionCode` 또는 검증 가능한 공통 행정구역 메타데이터로 공식 명칭을 표시하고, 도로명 주소는 별도 주소 필드로 보존한다.

## 화면 및 경로

- `/`: 사이드바·상단 헤더 크롬 없이 세 탭을 화면 최상단에 배치한다. 소비자·사업자 iframe은 Android 360×800 및 iPhone 390×844 CSS viewport preset을 제공하고, 관리자 운영 현황은 같은 뷰어에서 표시한다.
- `/overview`: 주요 카운트, 앱별 REST/tRPC 연결 상태, 최근 업무 활동, Mock 데이터 주의 표시
- `/integrations`: 소비자 REST·사업자 tRPC/REST 연결 상태, API 헬스 점검, 양방향 왕복 시나리오 실행 결과
- `/app-previews`: 소비자·사업자 앱의 별도 프리뷰 화면. 새 창으로 이동하지 않고 현재 대시보드에서 확인
- `/events`: 소비자/사업자 출처 태그, 이벤트 필터, 이벤트 큐 및 상태 표시
- `/stores`: 매장 목록, 상태, 검색·필터, 데모용 상태 변경
- `/coupons`: 쿠폰 상태·발행/수령/사용 수량 및 데모용 발행·중지
- `/reservations`: 예약 상태별 목록 및 데모용 상태 변경

모든 쓰기 작업은 Mock 저장소만 바꾼다. 대시보드 API 응답에 `mock: true`, 데이터 저장 범위 및 마지막 재시작 안내를 포함한다.

## 구현 구조

- `server/mock/central-store.ts`: 샘플 매장·쿠폰·소비자 claim·예약·이벤트, 상태전이, SSE 구독자, 테스트 초기화
- `server/mock/consumer-routes.ts`: 소비자 앱 호환 REST 라우트와 쿠폰 feed/wallet/claim/reservation/events
- `server/mock/bridge-router.ts`: 사업자 tRPC 호환 절차와 대시보드 운영 절차를 공통 store에 연결
- `server/mock/business-rest.ts`: 사업자 앱의 `/v1/business/...` 데이터 클라이언트 계약
- `server/routers.ts` 및 `server/_core/index.ts`: 중앙 업무 tRPC 등록, REST·CORS·health 라우트 연결
- `shared/bridge-contracts.ts`: 소비자·사업자 DTO와 상태 매핑
- `packages/region-picker/`: 사업자 MOIS 행정동 코드 정본, 계층·검색·코드변환 유틸리티, 공용 지역 선택 UI 및 스타일
- 소비자·사업자 앱의 local package link 및 `@tinkerbell/region-picker` import: 두 앱이 같은 데이터와 컴포넌트 구현을 참조
- `server/mock/central-store.ts`: 지역 타깃 코드와 소비자 feed 코드 필터의 정확한 일치
- 소비자 `client/src/contexts/RegionContext.tsx`: 선택한 행정동 코드·명칭의 전역 상태와 localStorage 동기화, 하위 화면의 지역 선택 단일화
- 소비자 Home·파트너 신청·모임 작성/검색 및 쿠폰 상세: 공유 RegionPicker, 10자리 code filter, 공통 메타데이터 표시
- 소비자 `server/consumer-api.ts` 및 repository: 10자리 지역코드 query/target match와 기존 name-only fixtures의 정본 코드 전환
- `server/mock/consumer-integration.ts`: 소비자 테스트 결제·파트너 신청 tRPC 절차를 Mock 이벤트로 기록
- `client/src/pages/PreviewWorkspacePage.tsx`: 헤더 없이 맨 위에 고정되는 단일 Preview 3탭, 앱별 iframe 유지, Android/iPhone viewport 선택 및 관리자 탭 진입 시 최신 상태 갱신
- `client/src/components/dashboard/AppShell.tsx`: 루트 Preview에서만 사이드바·상단 헤더·하단 메뉴를 숨기고, 그 밖의 관리 경로에는 기존 운영 내비게이션 제공
- 소비자·사업자 `client/src/index.css`: 320–430px 모바일 폭·iOS safe-area·동적 viewport 처리. 사업자 UI는 기존 모바일 전용 430px 캔버스 규칙을 유지
- `client/src/pages/` 및 `client/src/components/`: 운영 화면, 내비게이션, 상태표시, 테이블·폼
- `client/src/lib/`: API 연결 상태, 작업 mutation, 왕복 테스트 클라이언트
- `scripts/verify-bridge.ts`: 실제 HTTP로 소비자 REST↔사업자 tRPC/REST↔SSE 왕복 검증
- `docs/app-bridge-setup.md`: 소비자·사업자 앱의 공개 API URL 설정과 Mock 한계 안내
- 각 앱의 `.env.example` 및 API 연결 코드: 선택적 대시보드 Mock 주소 설정

## 설계 방향

- **Design Movement:** 절제된 운영 콘솔과 한국 로컬 커머스의 따뜻한 브랜드 감도를 결합한다.
- **Core Principles:** Mock/실서비스 상태를 혼동하지 않게 표시한다; 출처와 상태가 한눈에 보이게 한다; 빠르게 검색·분류·조치한다; 파괴적 실서비스 동작은 제공하지 않는다.
- **Color Philosophy:** 사업자 앱의 팅커벨 오렌지 `#FF6F0F`를 작업·활성 강조에 사용하고 웜그레이 `#F8F9FA` 배경과 흰색 패널로 밀도를 낮춘다. 성공/대기/오류는 의미 색상으로 구분한다.
- **Layout Paradigm:** 운영 관리 경로는 데스크톱의 고정 내비게이션과 넓은 업무 캔버스, 태블릿·모바일의 접히는 메뉴를 사용한다. 단일 Preview 루트는 이 크롬을 숨기고 화면 맨 위의 탭 바와 Android/iPhone 실제 CSS viewport 프레임만 남겨 앱 화면에 집중한다.
- **Signature Elements:** 프로토콜별 연결 상태 배지; 소비자/사업자 출처 배지; 이벤트와 데이터 변경을 잇는 타임라인.
- **Interaction Philosophy:** 검색·필터는 즉시 반영하고, Mock 변경은 토스트와 이벤트 로그로 확인한다. 연결 실패는 성공으로 위장하지 않는다.
- **Animation:** 가벼운 상태 전환과 짧은 페이드만 사용하며 `prefers-reduced-motion`을 따른다.
- **Typography System:** 한국어는 시스템 한글 글꼴/Pretendard 우선, 숫자·영문 메타데이터는 Inter 및 시스템 산세리프; 제목·수치·보조정보의 계층을 분명히 한다.
- **Brand Essence:** 소비자와 매장 운영 데이터를 하나의 Mock 진실 공급원에서 확인하는 운영 콘솔; 성격은 명료하고 실무적이며 투명하다.
- **Brand Voice:** 상태를 과장하지 않고 정확하게 설명한다. 예: “두 앱의 데이터가 같은 Mock 저장소를 바라봅니다.” / “실서비스 인증이 없어 운영 데이터 연결은 대기 중입니다.”
- **Wordmark & Logo:** 사용자가 제공한 팅커벨 ticket 마크를 대시보드 내비게이션과 WebDev `logoUrl` 메타데이터에 사용하고, 한글 워드마크와 조합한다.
- **Signature Brand Color:** `#FF6F0F`.

## 의존성 및 실행

기존 WebDev `web-db-user` 템플릿(React, Express, tRPC, Drizzle)과 이미 선택된 Server 기능을 사용한다. Mock 업무 데이터는 DB 없이 인메모리로 처리하며, 추가 외부 서비스·DB·결제·문자 자격증명은 등록하지 않는다. Preview는 WebDev 지정 포트 3000에서 기존 `pnpm dev`로 제공한다. 모든 브라우저 요청은 상대 경로를 사용한다. `/manus-routes.json`에는 실제 화면 경로만 선언한다.

## 연결 전제와 한계

소비자 앱은 REST 경로를 이미 사용하지만 사업자 앱의 중앙 typed REST client는 현재 홈 화면에 연결되어 있지 않으며, 주 업무 화면은 자체 tRPC를 쓴다. 구현은 해당 앱의 지원되는 업무 절차만 중앙 Mock에 분기하고 나머지 절차를 원래 API에 남긴다. 실제 소비자·사업자 배포본을 중앙 Mock에 연결하려면 Preview/운영 주소를 앱의 공개 API URL 설정에 지정해야 한다. 현재 제공 자료만으로 외부 배포본의 인증·CORS 정책을 변경할 수 없으므로, 이 저장소에서의 계약/왕복 테스트와 실운영 서버 연결 검증을 별도로 표시한다.


## 캐릭터 자산 복구
사용자가 제공한 투명 배경 캐릭터 이미지 원본은 보존하고, 모바일 표시용 1024×1024 WebP 파생본을 최적화한다. 소비자·사업자 앱 각각의 `client/public/tinkerbell-gift-fairy.webp`에 포함하고 앱 내 참조를 `/tinkerbell-gift-fairy.webp`로 통일하여 `/manus-storage` 원격 키가 없어도 홈 마감특가·커뮤니티·사업자 헤더에서 표시되게 한다.

## 사업자 쿠폰의 소비자 영역 라우팅 및 관리자 무료 발송
사업자 쿠폰 `special`은 소비자 홈의 당일특가, `discount`는 일반 할인 쿠폰 피드, `trial`은 소비자 체험단 모집 목록으로 매핑한다. 체험단은 단순 쿠폰 카드가 아니라 모집 인원·대상·리뷰 채널·마감일을 지닌 캠페인 DTO로 제공하고, 소비자 앱의 기존 체험단 컴포넌트에 표시한다. `hq_free` 및 발행 쿠폰의 배수 무료 발송은 생성 즉시 소비자에게 노출하거나 실제 발송하지 않는다. 대시보드 관리자에 미발송 대기열과 Mock 처리 버튼을 두고, 관리자가 승인한 경우에만 테스트용 소비자 피드로 배포한다. 외부 푸시·문자 발송은 호출하지 않는다.


## 당일 특가의 매장 주소 기준 5km 반경 노출

사업자 앱의 당일 특가 작성 화면에서는 행정동 선택을 숨기고 고정 안내 “매장 등록 주소 기준 반경 5km 자동 노출”을 표시한다. 사업자 쿠폰 요청은 매장 등록 도로명 주소와 `radiusKm: 5`, 빈 대상 행정동 목록을 중앙 브리지에 보낸다. 중앙 서버는 Maps 프록시의 서버 자격증명으로 주소를 좌표화하고, 주소가 확인되지 않으면 특가를 발행하지 않는다. 발행 시점 좌표를 특가 쿠폰 스냅샷에 저장한다.

소비자 앱이 이미 확보한 현재 위치 위도·경도를 `/api/v1/coupons` feed 요청에 함께 보내고, 중앙 서버가 유효한 좌표와 저장된 매장 좌표를 사용해 Haversine 거리 5,000m 이내의 신규 반경형 특가만 반환한다. 위치가 없거나 좌표를 검증할 수 없을 때 신규 반경형 특가는 반환하지 않는다. 기존 지역 대상 쿠폰과 일반 할인·체험단의 10자리 행정동 코드 필터는 유지한다. 이미 발행된 지역 타깃 Mock 쿠폰은 수정·삭제하지 않으며, 기존 행정동 타깃을 가진 레거시 특가도 기존 대상 지역 동작을 유지한다.

관련 코드는 `server/mock/geo.ts`(주소 좌표 변환·거리 계산), `server/mock/bridge-router.ts`와 `central-store.ts`(발행 검증·좌표 스냅샷·반경 필터), `consumer-routes.ts`(위치 query 검증), 사업자 `Home.tsx`(특가 고정 안내·주소 전달), 소비자 feed adapter/hook/Home(현재 위치 전달·반경 feed 반영)에 나눈다. 외부 Maps 사용은 프로젝트 제공 서버 프록시만 사용하며 브라우저로 비밀 자격증명을 전달하지 않는다.
