# 소비자·사업자 앱 중앙 Mock 브리지

## 목적과 범위

대시보드 서버가 테스트용 중앙 Mock API 역할을 합니다. 소비자 앱의 REST 요청, 사업자 앱의 지정 tRPC 요청, 사업자 REST 클라이언트, 대시보드 관리 화면이 서버의 동일한 인메모리 저장소를 사용합니다.

| 경로 | 프로토콜 | 연결되는 데이터 |
| --- | --- | --- |
| `/api/v1/coupons`, `/api/v1/me/coupons`, `/api/v1/consumer/*`, `/api/v1/events` | 소비자 REST/SSE | 쿠폰 피드·수령·지갑·예약·이벤트 |
| `/api/trpc/business.dashboard.*` | 사업자 tRPC | 매장 운영 요약 |
| `/api/trpc/business.coupons.*` | 사업자 tRPC | 쿠폰, claims, PIN 상태, 사용 내역 |
| `/api/trpc/business.bookings.*` | 사업자 tRPC | 예약 조회·상태 전이 |
| `/api/v1/business/*` | 사업자 REST | typed REST 쿠폰·사용·PIN 데이터 계약 |

사업자 tRPC 라우팅은 선택형입니다. `VITE_CENTRAL_MOCK_URL`을 설정하면 위 목록의 핵심 절차만 대시보드로 보냅니다. 계정·파일·채팅·체험단·지원 등 나머지 사업자 절차는 기존 사업자 API에 남습니다. 실제 사업자 앱의 보호 라우트는 앱 자체 로그인/권한 흐름을 유지하므로, 이 Mock 연결은 운영 인증·권한 계층을 대체하지 않습니다.

## 앱 환경 설정

빌드 전에 각 앱의 공개 환경 변수를 설정한 뒤 다시 빌드해야 합니다.

- 소비자 앱: `VITE_DANGAM_API_URL=<대시보드 origin>` 또는 `<대시보드 origin>/api`.
- 사업자 앱 tRPC: `VITE_CENTRAL_MOCK_URL=<대시보드 origin>`.
- 사업자 앱 typed REST client: `VITE_API_BASE_URL=<대시보드 origin>/api`.
- 연결 실패를 숨기지 않는 통합 확인에는 `VITE_API_MOCK_FALLBACK=false`를 권장합니다.

실제 대시보드 origin은 WebDev Preview/배포 주소를 사용하세요. `VITE_*` 설정은 프론트엔드 빌드에 포함되므로 여기에 비밀키, 사용자 토큰, DB 주소를 넣지 마세요. 대시보드는 현재 cross-origin Mock 요청을 위해 `/api`에서 CORS를 허용합니다.

## 테스트 데이터와 주의

- 데모 매장 ID: `550e8400-e29b-41d4-a716-446655440001` (`팅커벨 역삼점`).
- Mock 사업자 PIN: `1234` (대시보드 tRPC 데모 시나리오 전용).
- Mock 데이터는 프로세스 메모리에만 저장되고 서버 재시작 때 샘플로 돌아갑니다.
- 전체 Mock API는 테스트용으로 인증/관리자 권한을 제공하지 않습니다. 공개 운영 API나 실고객 데이터로 사용하지 마세요.
- PG 결제, 카드/계좌, 문자·알림톡, 실정산·송금은 연결하지 않습니다. 정산 상태는 `not_connected`, 알림 요청은 `mock_accepted`로 응답합니다.
- 대시보드의 왕복 시나리오는 사업자 tRPC 쿠폰 생성→소비자 REST 피드·수령→사업자 tRPC claim·사용 완료→소비자 지갑 재조회 순으로 같은 ID를 검증합니다.

## 사업자 앱 UI 미리보기

개발 서버에서 `/?demo=1`로 열면 인증 없이 샘플 사업자 화면을 확인할 수 있습니다. 이 모드는 개발 빌드에서만 활성화되고, 수정 내용은 해당 브라우저의 로컬 저장소에만 저장됩니다. 운영 서버의 실제 데이터/API를 변경하지 않습니다. 일반 로그인 흐름을 볼 때는 쿼리 없이 `/`를 여세요.


## 팅커벨 캐릭터 자산
소비자 앱과 같은 `/tinkerbell-gift-fairy.webp` 정적 자산을 `client/public`에 번들합니다. 사업자 상단 브랜드 영역도 같은 이미지를 사용하고, 로드 실패 시 로컬 팅커벨 마크로 대체합니다.
