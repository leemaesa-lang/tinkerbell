# 쿠폰 피드 API 계약 초안 v1

**상태:** 공개 쿠폰 피드 계약 v1.0.0이 공유 패키지 `packages/coupon-contract`에 구현되고 검증 테스트를 통과했습니다. 실제 API·인증·DB 연결은 아직 구현되지 않았습니다.
**목표:** 사업자 앱에서 발행한 쿠폰이 Consumer 홈에 안전하게 나타나고, 쿠폰함·클레임·사용 흐름이 단일 권한 원장과 일치하도록 하는 데이터 계약을 정의합니다.

## 설계 원칙

1. 실제 사업자 서비스와 MySQL 쿠폰 모델을 원장 후보로 두되, DB 연결 및 적용된 migration 확인 전에는 운영 원장으로 확정하지 않습니다.
2. Consumer는 사업자 테이블을 직접 읽거나 사업자 전용 `business.coupons.list`를 호출하지 않습니다.
3. Consumer UI, `ConsumerCouponDto`, 현재 D-Day 표기, 쿠폰함/예약/PIN 화면은 유지합니다. 통합은 Consumer의 기존 `createDangamApi → useSharedConsumerFeed → sharedConsumerBridge` 경계 뒤에서 수행합니다.
4. 중앙 Mock, Consumer 메모리 repository, `shared-coupons` 메모리 Map은 상용 원장으로 사용하지 않습니다.
5. 브라우저에는 tenant token, 서비스 비밀값, 사업자 사용자 권한 근거를 전달하지 않습니다. server-to-server 호출만 비밀 자격 증명을 사용합니다.
6. 매장 위치와 쿠폰 대상 지역은 별개입니다. 매장 주소/좌표는 매장 프로필에서 오고, `targetRegionCodes`는 사업자가 쿠폰마다 선택한 대상 행정동입니다. 소비자의 현재 검색 지역 변경은 쿠폰 원장/사업자 매장 위치를 바꾸지 않습니다.

## 제안 데이터 경로

```text
사업자 인증 세션
  → 사업자 서버(매장 멤버십·역할·사업자 인증 검사)
  → 사업자 쿠폰 원장(MySQL 후보, draft → active 등)
  → 공개 가능한 쿠폰 read projection / 버전드 서비스 계약
  → Consumer 서버의 `/api/v1/coupons` 호환 어댑터
  → 기존 `useSharedConsumerFeed` 및 `sharedConsumerBridge`
  → 기존 Consumer Home 카드와 D-Day UI
```

Consumer server가 사업자 서비스에서 feed를 가져오는 server-to-server 방식이 기본 제안입니다. 브라우저가 사업자 DB나 중앙 tenant credential에 직접 접근하는 구조는 금지합니다. 현재 코드에는 이 경로가 아직 구현되어 있지 않습니다.

## 제안 엔드포인트

### 공개 카탈로그 읽기

Consumer 앱이 현재 사용하는 호환 경로를 유지합니다.

```http
GET /api/v1/coupons?regionCodes=1168064000,4117151000&campaignKind=standard&limit=40&cursor=<opaque>
```

요구사항:

- 응답은 공개가 승인된 매장·쿠폰 필드만 포함합니다.
- 기본 응답에서 `draft`, 비활성/승인 대기 매장, 기간 외 쿠폰, 잔여수량 0인 쿠폰을 숨깁니다.
- 지역 필터 의미는 서버가 결정합니다. 허용 코드는 현재 공용 10자리 행정동 데이터와 일치해야 합니다. `storeRegionCode`와 `targetRegionCodes`를 혼용하지 않습니다.
- `limit`은 서버 상한(제안 100)을 둡니다. `cursor`는 opaque하고 안정적인 정렬 기준(발행일+고유 ID 등)을 사용합니다.
- 기존 Consumer 응답 envelope/DTO는 어댑터에서 유지합니다. 현재 화면이 필요로 하는 `ConsumerCouponDto` 필드를 갑자기 제거하거나 이름을 바꾸지 않습니다.

### 인증된 쿠폰 받기·쿠폰함

이 경로는 사용자 인증, 통합 subject 규칙, 시스템 오브 레코드 합의 전에는 연결하지 않습니다.

```http
POST /api/v1/coupons/{couponId}/claims
GET  /api/v1/me/coupons
```

- 클레임·쿠폰함·예약·반환·사용 요청은 OAuth/session 검증 후 서버가 얻은 subject로 처리합니다. `x-user-id`, 브라우저 localStorage ID를 상용 사용자 신원으로 신뢰하지 않습니다.
- 멱등성 키는 actor·operation 범위에서 unique하게 저장하고 재시도 때 같은 결과를 반환합니다.
- stock, monthly restriction, membership, target eligibility는 원장 서버가 transaction 안에서 다시 확인합니다. feed에 표시된 claimability는 권한 결정 근거가 아닙니다.
- PIN은 응답에 포함하지 않습니다. 실제 4자리 PIN 검증과 사용 상태 전환은 사업자 서버의 결과만 신뢰합니다.
- Consumer 화면 상태는 기존 `ACTIVE`, `USED`, `EXPIRED`, `RETURNED` 의미를 보존하고, 내부 사업자 상태 매핑은 API 경계에서만 처리합니다.

### 실시간 변경

```http
GET /api/v1/events?cursor=<lastEventId>
```

현재 process-local SSE를 운영 이벤트 버스로 취급하지 않습니다. 운영용으로는 transaction outbox, 안정적인 `eventId`, cursor 재생, scope 검사, 재시도 및 중복 제거가 준비된 후 교체합니다. Consumer는 이벤트를 무조건 권한 있는 데이터로 적용하지 않고 feed/wallet을 다시 조회합니다.

## 제안 Feed 응답 의미

내부 feed projection은 다음 의미를 가져야 합니다. 공개 응답의 정식 JSON schema와 타입은 `packages/coupon-contract/src/v1.ts`에서 관리합니다.

| 의미 | 출처/규칙 |
|---|---|
| `couponId` | 사업자 쿠폰의 안정적인 public UUID. 내부 auto-increment DB ID는 노출하지 않습니다. |
| `merchantId`, `storeId` | 계정/매장 public ID를 분리해서 전달합니다. `merchantName`과 `branchName`도 분리합니다. |
| 공개 매장 정보 | 승인된 상호·지점명·주소·공식 매장 지역만 공개 projection에 둡니다. 전화·영업시간은 공개 출처와 공개 근거가 확인되기 전 제외합니다. 사업자 등록번호, 대표자 개인정보, 멤버/정산 데이터도 제외합니다. |
| 가격·혜택 | 정수 KRW 가격을 사용합니다. 퍼센트 할인은 `Math.round(originalPrice × rate / 100)` 후 정상가로 제한하고, 정액 할인은 정상가로 제한합니다. 최종가는 정상가−할인액이며 표시율은 할인액/정상가를 반올림합니다. 증정은 `gift` 유형으로 표현하고 허위 100% 할인을 만들지 않습니다. |
| 날짜 | `usageStartDate`, `usageEndDate`는 `YYYY-MM-DD` KST 날짜 전용값으로 전달합니다. 이벤트 시각은 UTC `Z` ISO-8601로 분리합니다. D-Day 표시는 기존 Consumer 로직을 유지합니다. |
| 지역 | `targetRegionCodes`는 정식 10자리 행정동 코드 배열입니다. 매장 주소의 행정동 코드는 별도 `storeRegionCode`입니다. 반경형 쿠폰은 `radiusKm`·등록 매장 좌표 의미를 별도 필드로 유지합니다. |
| 재고/상태 | 피드에는 승인·활성 매장, 발행·활성·KST 유효, 잔여 발급 가능 수량이 1개 이상인 쿠폰만 반환합니다. `remainingQuantity = max(0, issueQuantity × distributionMultiplier − issuedCount)`이며 성공한 claim 때 감소하고 사용 시 감소하지 않습니다. |
| 매체 | schema는 자격정보가 없는 HTTPS URL 형식을 검사합니다. 실제 service는 매장 소유권과 영속성이 확인된 asset만 반환하고 임의 data URL, raw storage key, 삭제된 asset을 거부해야 합니다. |
| 개인별 적격성 | 공개 feed와 개인화 claimability를 구분합니다. 개인 조건이 필요한 경우 검증된 subject/profile에 대해서만 reason code를 제공합니다. |

제안 envelope:

```json
{
  "schemaVersion": "1.0.0",
  "requestId": "server-generated-uuid",
  "serverTime": "2026-10-22T02:00:00.000Z",
  "nextCursor": null,
  "data": []
}
```

오류 envelope는 안정된 공개 코드만 포함하고 자유 형식 내부 메시지는 반환하지 않습니다. v1 feed 코드에는 `UNAUTHENTICATED`, `AUTH_REQUIRED`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVICE_UNAVAILABLE`, `INTERNAL_ERROR`가 있습니다. 사업자 내부 DB 오류·SQL·token 상세를 Consumer에 반환하지 않습니다.

## 사업자 쿠폰 표시 규칙

- 사업자의 발행/관리 목록은 기존 사업자 권한 UI를 유지합니다. 카드 미리보기는 Consumer가 받는 공개 DTO projection을 사용하되, 사업자 전용 관리 정보(발행·클레임 수, 내부 승인 상태, 작업 버튼)는 별도 영역에 표시합니다.
- 소비자 공개 feed는 **사업자 계정 검증 + 매장 활성 + 쿠폰 `active` + 기간 유효 + 잔여 재고 + 대상 조건**을 서버에서 만족한 항목만 노출합니다.
- `draft`는 생성 성공과 발행/활성화를 구분해 숨깁니다. 활성화 실패는 사업자에게 상태 오류로 보여야 하며, 목록/소비자에 성공한 것처럼 표시하지 않습니다.
- 새로 발행/상태 변경 후 Consumer 갱신은 durable event 또는 재조회로 처리합니다. 두 앱이 서로 localStorage를 공유하는 것으로 실시간 동기화했다고 간주하지 않습니다.

## 확정 전에 필요한 결정과 검증

1. 실제 운영 원장 DB의 소유자·연결 상태·적용 migration ID를 비밀값 노출 없이 검증합니다. Partner MySQL은 현재 **후보**이지 확인된 운영 DB가 아닙니다.
2. Consumer와 Partner가 동일 OAuth issuer/audience/subject를 사용할 수 있는지 검증합니다. 아니라면 Consumer server가 어떻게 인증된 subject를 Partner에 위임할지 정해야 합니다. 브라우저의 임의 `userId`는 허용하지 않습니다.
3. **계약 결정 완료:** `remainingQuantity = max(0, issueQuantity × distributionMultiplier − issuedCount)`이며 성공한 claim에서 원자적으로 감소하고 사용 시 감소하지 않습니다. 실제 원장 트랜잭션·중복 claim 방지는 server implementation에서 검증해야 합니다.
4. **계약 결정 완료:** 퍼센트·정액 할인 산식과 `gift` 별도 유형을 승인했습니다. experience/meetup mapping과 실제 media ownership/permanence 정책은 운영 서비스에서 결정·검증해야 합니다.
5. 피드 cursor의 안정 정렬, endpoint의 KST cutoff/즉시 만료 처리, idempotency 수명, claim용 오류 범위와 event replay 보장을 운영 구현 전 확정합니다. v1 feed 계약의 schemaVersion·공식 지역 코드 검사·오류 코드는 정의했습니다.
6. isolated staging fixture와 버전 관리/backup 복구 절차를 준비합니다. 공개 Mock routes 및 브라우저 중앙 브리지는 상용 traffic에서 제외합니다.

## 현재 적용 상태

공유 계약 패키지와 계약 테스트만 추가했습니다. Consumer 카드/UI, DTO, 서버 endpoint, 사업자 쿠폰 데이터, 인증 설정, DB, migration, secrets, 배포, Git history는 변경하지 않았습니다. 위 인증·원장·staging 결정이 확인되기 전에는 운영 데이터 동기화가 아직 준비되지 않은 상태입니다.

## 2026-10-22 승인된 계약 v1 구현 상태

승인된 공개 데이터 계약은 `@tinkerbell/coupon-contract` v1.0.0으로 추가했습니다. Consumer와 Merchant package manifest 및 pnpm lockfile에 같은 로컬 링크가 등록되어 있으며, 요청·응답·오류 스키마, 공식 행정동 코드 검증, 할인 산식, 증정 유형, 남은 claim 용량 계산을 공유합니다. 검증 결과는 root `pnpm check` 통과, 계약 테스트 14개 및 공식 지역 데이터 테스트 6개 통과입니다.

이 완료는 계약·타입·로컬 패키지 연결에 한정됩니다. 실제 Consumer feed endpoint, 사업자 서비스 인증, 매장 승인/미디어 소유권 검증, 원장 DB 연결·migration, claim transaction, real-time event, 자격증명과 배포는 구현하거나 실행하지 않았습니다. 실제 API를 구현하기 전 원장 소유자/DB 상태와 Consumer·Merchant 인증 subject 매핑을 별도 확인해야 합니다.
