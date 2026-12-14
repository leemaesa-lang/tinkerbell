# 소비자·사업자 앱 중앙 Mock 브리지

## 목적과 범위

대시보드 서버가 테스트용 중앙 Mock API 역할을 합니다. 소비자 앱의 REST 요청, 사업자 앱의 지정 tRPC 요청, 사업자 REST 클라이언트, 대시보드 관리 화면이 서버의 동일한 인메모리 저장소를 사용합니다.

| 경로 | 프로토콜 | 연결되는 데이터 |
| --- | --- | --- |
| `/api/v1/coupons`, `/api/v1/me/coupons`, `/api/v1/consumer/*`, `/api/v1/events` | 소비자 REST/SSE | 쿠폰 피드·수령·지갑·예약·이벤트 |
| `/api/trpc/integration.submitMembershipPayment`, `integration.confirmTestMembershipPayment`, `integration.submitPartnerApplication` | 소비자 tRPC | 실제 청구 없는 Mock 결제·파트너 신청 이벤트 |
| `/api/trpc/business.dashboard.*` | 사업자 tRPC | 매장 운영 요약 |
| `/api/trpc/business.coupons.*` | 사업자 tRPC | 쿠폰, claims, PIN 상태, 사용 내역 |
| `/api/trpc/business.bookings.*` | 사업자 tRPC | 예약 조회·상태 전이 |
| `/api/v1/business/*` | 사업자 REST | typed REST 쿠폰·사용·PIN 데이터 계약 |

사업자 tRPC 라우팅은 선택형입니다. `VITE_CENTRAL_MOCK_URL`을 설정하면 위 목록의 핵심 절차만 대시보드로 보냅니다. 계정·파일·채팅·체험단·지원 등 나머지 사업자 절차는 기존 사업자 API에 남습니다. 실제 사업자 앱의 보호 라우트는 앱 자체 로그인/권한 흐름을 유지하므로, 이 Mock 연결은 운영 인증·권한 계층을 대체하지 않습니다.

통합 Preview는 로그인 없이 화면을 확인하기 위해 사업자 앱을 `?demo=1`로 엽니다. 이 데모 화면에서도 `VITE_CENTRAL_MOCK_URL`이 설정되어 있으면 **새 쿠폰 발행과 쿠폰 활성/중지 상태**는 중앙 브리지의 사업자 tRPC로 전송되고, 생성된 중앙 ID를 사용합니다. 다른 데모 업무 동작은 브라우저 로컬 샘플 상태에 남으며, 이미 중앙에 발행된 쿠폰의 상세 편집은 아직 지원하지 않습니다. `hq_free` 쿠폰은 사업자가 요청 형태로 등록할 수 있지만 무료 발송 처리 권한/버튼은 관리자 대시보드 Mock 큐에만 두고, 실제 발송은 하지 않습니다.

## 앱 환경 설정

빌드 전에 각 앱의 공개 환경 변수를 설정한 뒤 다시 빌드해야 합니다.

- 소비자 앱 REST: `VITE_DANGAM_API_URL=<대시보드 origin>` 또는 `<대시보드 origin>/api`.
- 소비자 앱 테스트 결제/파트너 신청 tRPC: `VITE_CENTRAL_MOCK_URL=<대시보드 origin>`.
- 사업자 앱 tRPC: `VITE_CENTRAL_MOCK_URL=<대시보드 origin>`.
- 사업자 앱 typed REST client: `VITE_API_BASE_URL=<대시보드 origin>/api`.
- 연결 실패를 숨기지 않는 통합 확인에는 `VITE_API_MOCK_FALLBACK=false`를 권장합니다.

실제 대시보드 origin은 승인된 비공개 테스트 환경에서만 사용하세요. `VITE_*` 설정은 프론트엔드 빌드에 포함되므로 여기에 비밀키, 사용자 토큰, DB 주소를 넣지 마세요. `/api`의 wildcard CORS는 development Preview에 한정되며, development 서버를 공개 외부 staging에 노출하지 마세요.

## 쿠폰 상세정보 동기화

- 사업자 Preview에서 새 쿠폰을 발행하면 제목·설명·매장명, 축약 지역명, 종료일, 당일특가 마감 시각과 `mediaItems` 사진·영상/포스터를 중앙 Mock으로 보냅니다.
- 소비자 REST 피드와 쿠폰 API는 같은 원본 필드를 전달합니다. 일반 쿠폰 기간 표시는 종료일만 사용하고, 특가는 KST 기준 오늘·내일 또는 해당 날짜와 마감시각을 표시합니다.
- Business REST 쿠폰 create에서 `couponType`은 할인 방식(`discountType`)과 별도 필드다. `special`에는 `specialValidityDays` (`1` 또는 `2`)와 `specialCutoffTime`이 필수이며, 응답 `endsAt`은 그 날짜의 정확한 KST 마감시각이다.
- 소비자 DTO에는 전체 도로명 주소를 전달하지 않고 “군포”, “산본” 같은 지역 이름만 넣습니다.
- Preview 브리지의 사진·영상 payload는 인메모리 전송용으로 합계 42MB(encoded) 이하이며, 운영용 대용량 미디어 저장소를 뜻하지 않습니다.

## 공통 행정구역 선택 및 타깃팅

- 사업자 앱이 사용하던 `jscode20260930` 행정동 데이터셋(3,628개 10자리 코드)을 `packages/region-picker`가 정본으로 소유합니다. 사업자 앱과 소비자 앱은 데이터·계층·검색·`RegionPicker` UI를 같은 링크 패키지에서 가져옵니다.
- 사업자 쿠폰 타깃과 소비자 동네 선택·피드 조회는 동 이름이 아닌 동일한 10자리 행정동 코드로 매칭합니다. 소비자 REST `/api/v1/coupons?districts=`와 체험단 조회에도 코드 목록을 전달합니다. 이름만 남은 이전 localStorage 값은 계층 정보로 하나의 행정동이 확정되는 경우에만 코드로 이행합니다. “중앙동”처럼 중복되는 이름은 임의 선택하지 않고 사용자가 다시 고르게 합니다.
- 사업자의 `__district__:<시·도>:<시·군·구>` 전체 구 선택 및 `__nationwide__` 전국 선택은 공유 코드 규칙으로 검증·해석합니다. 임의 지역명/코드는 중앙 API에서 거부하고, consumer DTO에서 지역 표시가 필요한 경우 10자리 코드를 행정동 이름으로 변환합니다.
- `서울특별시 강남구 역삼1동`의 공통 코드는 `1168064000`입니다. 공유 모듈 단위 검증과 중앙 consumer-feed 검증이 사업자 생성 코드와 소비자 조회 코드의 일치를 확인합니다.

## 테스트 데이터와 주의

- 데모 매장 ID: `550e8400-e29b-41d4-a716-446655440001` (`팅커벨 역삼점`).
- Mock 사업자 PIN: `1234` (대시보드 tRPC 데모 시나리오 전용).
- Mock 데이터는 프로세스 메모리에만 저장되고 서버 재시작 때 샘플로 돌아갑니다.
- 일반 development Mock API(operations/resetDemo 포함)는 테스트 전용이며 모든 업무 절차에 운영 관리자 인증을 제공하지 않습니다. 전화번호 공개 절차만 `role=admin`과 `TINKERBELL_SUPER_ADMIN_OPEN_IDS`를 별도로 확인합니다. 개발 Mock 서버를 공개 운영 API나 외부 staging에 사용하지 마세요.
- PG 결제, 카드/계좌, 문자·알림톡, 실정산·송금은 연결하지 않습니다. 결제 요청은 Mock 이벤트만 남기며 실제 청구는 없습니다. 파트너 신청 이벤트에는 신청자 이름·연락처·계좌번호 원문을 보관하지 않습니다.
- 쿠폰 유형은 `special` → 소비자 당일 특가, `discount` → 일반 쿠폰 피드, `trial` → `/api/v1/consumer/campaigns` 체험단 모집으로 연결됩니다. 소비자 당일 특가 수령은 중앙 쿠폰 ID를 유지합니다.
- `hq_free`는 관리자가 쿠폰 관리 화면의 무료 발송 대기열에서 Mock 승인하기 전까지 소비자 피드·앱 목록·claim에서 숨깁니다. 승인 뒤에만 Preview에서 공개/claim 가능하며 실제 푸시·문자·광고 전송은 없습니다. 일반 Mock 절차를 운영 통제/보안으로 간주하지 마세요.
- 안전한 재현은 `pnpm test:bridge:local`을 사용합니다. 임시 서버는 `HOST=127.0.0.1`로만 바인드하고 DB/provider 자격증명을 빈 값으로 덮어씁니다. 기존 `pnpm test:bridge`는 지정한 `BRIDGE_ORIGIN`을 실제 호출하므로 공개·운영·실 staging origin을 지정하지 마세요.
