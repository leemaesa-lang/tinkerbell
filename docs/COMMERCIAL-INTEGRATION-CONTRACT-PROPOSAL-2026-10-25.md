# Consumer·Merchant·Admin 상용 통합 계약 초안

- **상태:** `DRAFT / READ-ONLY AUDIT / NOT IMPLEMENTED`
- **기준일:** 2026-10-25
- **목표:** Consumer, Merchant, Admin의 실제 런타임 저장 경로와 Root Core 단일 정본 목표를 분리해 기록하고, 상용 API·저장소 계약을 구현 전에 합의한다.
- **안전 경계:** Track B의 자동 해제 없는 staging write **NO-GO**는 유지한다. 이번 대조는 저장소 내 코드·문서 정적 검토뿐이다. DB 접속/쿼리, DDL·migration·fixture/data write, 외부 발송/네트워크, 인프라 변경, 배포는 수행하지 않았다.
- **해석:** 아래 URL과 payload는 계약 논의를 위한 제안이다. 현재 API로 배포되었거나 승인된 계약을 뜻하지 않는다.

## 1. 결론

**세 앱의 상용 저장소 통합은 아직 완료되지 않았다.** Consumer와 Merchant는 서로 별도의 MySQL persistence 경로를 가지고 있으며, Root Admin의 업무 화면/API는 Preview에서 in-memory `CentralMockStore`를 사용한다. Production Root MySQL은 사용자·인증 등 일부 도메인 경로를 제공하지만 Consumer claim, Merchant store/coupon, redemption, coupon ledger, durable outbox를 모두 소유하는 구현 근거는 확인되지 않았다.

목표는 앱들을 브라우저에서 서로 직접 연결하는 것이 아니라, 각 앱의 서버가 사용자/사업자/관리자 인증 후 Root Core의 제한된 내부 API를 호출하도록 하는 것이다. 권위 데이터와 redemption의 원자적 변경은 물리적으로 격리된 Root MySQL 단일 업무 트랜잭션에 모으고, 각 앱은 도메인 소유권을 유지하되 Root 내부 API 경계로 논리 분리한다.

## 2. 현재 실행 경로와 목표 간 차이

| 영역 | 현재 확인된 저장/API 경로 | 상용 통합 목표와 차이 |
|---|---|---|
| **Consumer** | OAuth 세션은 `openId`를 사용한다. Production API는 Consumer 자체 `DATABASE_URL` 및 Consumer Drizzle schema/repository의 coupons, user-coupons, orders, reservations를 사용한다. Development만 memory repository 및 shared preview coupon map을 선택한다. | Consumer claim/wallet은 Root의 권위 `consumer_coupon_claims`와 ledger/outbox에 연결된 production adapter가 아니다. Root와 같은 물리 MySQL을 쓴다는 증거도 확인되지 않았다. |
| **Merchant** | Merchant 서버는 별도 `DATABASE_URL`과 `business_*` 테이블을 사용한다. 매장, 쿠폰, claim, redemption이 Merchant DB 내 workflow에 저장된다. Merchant redemption은 해당 DB 안에서 매장 선잠금·소속 재검증·상태 갱신을 수행한다. 로컬 mock은 browser `localStorage`를 사용한다. | 내부 redemption 로직의 검증은 유용한 기존 코드지만 Consumer/Root와 공유하는 단일 DB 트랜잭션이 아니다. 외부 API의 `storeId`/`accountId` 및 Root Preview의 `storePublicId` 매핑도 통일되어 있지 않다. |
| **Root/Admin** | Root Drizzle DB에는 `users.openId` 등 일부 Core/identity schema가 있다. Admin 운영 summary 및 stores/coupons/reservations/redemptions 경로는 Preview에서 `centralStore`의 Map/배열을 사용한다. Production Core router에는 Preview `ops` 업무 API가 없다. | Root 업무 정본·production Admin API와 운영 감사 권한은 미구현이다. Preview dashboard 숫자와 memory redemption은 재무/정산 원장 증거가 아니다. |
| **공통 이벤트** | Preview 이벤트와 알림은 process memory 및 development-only scheduler에 기록된다. | Durable Root Outbox와 Consumer/Merchant Inbox/eventId dedup 경로는 확인되지 않았다. |

### 주요 코드 근거

- Consumer 인증/DB 선택/Preview shared feed: `consumer/server/consumer-api.ts:21-32, 58-72, 354-412`; Consumer claim transaction: `consumer/server/consumer-db-repository.ts:134-168`.
- Consumer 전용 테이블: `consumer/drizzle/schema.ts:134-140`.
- Merchant 별도 DB와 store/coupon/claim workflow: `merchant/server/db.ts:8-18`, `merchant/drizzle/schema.ts:48-108, 155-197`, `merchant/server/business/coupons.ts:131-299`.
- Merchant redeem의 기존 매장 선잠금과 소속 검증: `merchant/server/business/coupons.ts:301-400`, `merchant/server/business/coupon-scope.ts:47-59, 99-139`.
- Root Preview API가 development 전용이며 production에서는 별도 core router를 쓰는 경계: `server/_core/api-surface.ts:17-39`, `server/_core/core-app-router.ts:6-17`.
- Admin Preview 업무 API와 memory store: `server/mock/bridge-router.ts:197-234`, `server/mock/central-store.ts:301-395`.
- 비개발 Admin 권한 검사는 일부 구현되어도 production router의 업무 API가 별도로 필요하다: `server/_core/trpc.ts:63-95`.
- 격리 증빙 5개 항목이 미확인인 현재 gate: `docs/PHASE5-STAGING-READINESS-GATE-REVIEW-2026-10-25.md:116-128`.

이 내용은 정적 코드 경로의 대조다. `DATABASE_URL` 값, 실제 DB 물리 인스턴스, production data, network path를 조회하거나 확인한 결과가 아니다.

## 3. 목표 데이터 소유권

| 논리 소유자 | Root 물리 저장 경계에서의 목표 책임 |
|---|---|
| **Merchant domain** | 사업자 계정, 매장, 매장 멤버십/권한, 쿠폰 정의·발행·중지·종료. 물리 테이블이 Root MySQL에 배치되어도 도메인 소유권은 Merchant에 둔다. |
| **Consumer domain** | claim 상태 정본 후보 `consumer_coupon_claims`. Wallet은 claim 기반 projection으로 읽고 별도 잔액 원장을 만들지 않는다. |
| **Root Core Ledger** | redemption 결과 및 멱등 처리, append-only `coupon_ledger_entries`, `transaction_outbox`; 후속 adapter는 각자 Inbox/eventId dedup을 책임진다. |
| **Admin domain** | moderation, 사업자/매장 승인, 운영 감사와 읽기 전용 대시보드. 권한 있는 mutation은 이유·행위자·시각을 기록해야 한다. |

`users.openId VARCHAR(64)`는 승인된 기준에 따라 **논리 참조**로 사용하고 물리 FK는 추가하지 않는다. Merchant account ID와 Consumer `openId`는 별도 식별자다. 명시적 mapping 근거·승인 없이 전화번호/이메일만으로 병합하거나 사업자 권한을 상속하지 않는다. 공용 Store ID는 `storePublicId`를 canonical 표기로 제안하되, 기존 Merchant 내부 PK와 외부 API의 `storeId`/`accountId`의 변환·수명주기는 아직 계약 결정이 필요하다.

이 소유권·분개 정책은 목표/승인된 방향이지, 현재 테이블이 이미 Root에 존재한다는 선언이 아니다. 할인비 기본은 승인된 **가맹점 전액 부담**이고, 원장 최소 5년 및 Outbox/Inbox/멱등 결과 90일 운영 보존 기준도 기존 승인 문서를 따른다. 실제 계정 코드·정산 수수료·구독 청구·취소 기준은 별도 미결이다.

## 4. Root 내부 API 계약 제안 (초안, 실행 경로 아님)

브라우저에서 Root Core나 다른 앱의 DB/API를 직접 호출하지 않는다. Consumer/Merchant/Admin backend가 M2M 인증으로 Root internal API를 호출한다. Root는 서비스 identity뿐 아니라 행위자 context도 검증한다. `openId`, `authenticatedMerchantAccountId`, `storePublicId`, Admin role을 client payload만으로 신뢰하면 안 된다.

제안 endpoint 그룹은 다음과 같다. 경로와 DTO 필드는 합의 전이라 **이 문서에서만 사용하는 placeholder**다.

| 호출자 | 제안 책임/endpoint group | 필수 서버 검증 |
|---|---|---|
| Consumer backend | `GET /internal/v1/consumer/coupons`; `POST /internal/v1/consumer/coupon-claims` | Root의 활성 쿠폰·지역 타깃·발행기한을 기준으로 반환. claim 시 인증 컨텍스트에서 `openId`를 얻고 coupon 상태/재고/타깃을 원자적으로 다시 검증한다. Home의 다중동 탐색 선택은 feed filter용이며 claim 권한 증거로 사용하지 않는다. |
| Merchant backend | `POST /internal/v1/merchant/stores/{storePublicId}/coupons`; `PATCH .../coupons/{couponPublicId}`; `POST /internal/v1/merchant/redemptions` | 인증 account와 요청 store의 소속/role을 Root 데이터로 확인하고 coupon/store/claim/account 관계를 같은 Root 경계에서 재검증한다. 멱등 scope는 승인된 `authenticatedMerchantAccountId + storeId + operation + idempotencyKey`를 따른다. |
| Admin backend | `/internal/v1/admin/overview`, moderation, merchant/store approval 및 settlement query/command 그룹 | Production Admin session/role, 최소 권한, mutation audit 및 데이터 마스킹. 공개 Consumer/Merchant 토큰과 권한을 공유하지 않는다. |

이 draft에서 의도적으로 확정하지 않은 항목: 실제 공개/내부 base path, M2M 토큰 서명·mTLS 방식, key rotation/audience/scope, user actor assertion의 전달/검증, error code/versioning, pagination/cache, Admin 최고관리자 권한 분리. 이들은 보안·운영 계약 승인 전 코드에 하드코딩하지 않는다.

## 5. Redemption/ledger/event 원자성

Redemption은 Consumer/Merchant별 DB를 각각 갱신하는 분산 트랜잭션으로 구현하지 않는다. 최종 승인된 Root 설계의 **멱등 예약과 업무 트랜잭션 분리**를 유지한다:

1. 서버 권한 확인 뒤 idempotency fingerprint와 lease만 별도로 예약·보존한다. 업무 데이터는 변경하지 않는다. 같은 키의 다른 canonical request는 `409 Conflict`를 반환한다.
2. 업무 트랜잭션에서 authenticated account에 결속된 store row를 먼저 잠근다. 그 뒤 store/account/coupon/claim의 4중 소속을 확인하고, claim을 잠근 상태에서 TOCTOU를 다시 검사한다.
3. claim 상태·redemption 최종 결과·복식부기 ledger·outbox를 단일 Root MySQL transaction에 함께 커밋하거나 롤백한다. 순서는 기존 승인안과 일치시켜야 하며, 외부 I/O는 transaction 내부에서 하지 않는다.
4. DB-level timeout과 실제 connection rollback, 5초 transaction 상한, canonical fingerprint/keyVersion 보존, `sum(debit) = sum(credit)`, 원본 초과 역분개 금지를 별도 acceptance로 유지한다.

Outbox event envelope 초안은 `eventId`, `eventType`, `schemaVersion`, `occurredAt`, `producer`, `aggregateType`, `aggregatePublicId`, `correlationId`, `causationId`, `actorRef`, `payload`를 포함한다. 원문 PIN, 전화번호, DI, 인증 token, 외부 비밀키는 payload/log에 넣지 않는다. 각 수신자는 event effect와 Inbox dedup을 원자적으로 기록한다. event schema/payload와 service authentication은 계약 승인 전 최종으로 고정하지 않는다.

## 6. 미결 결정/착수 차단 항목

1. **Root 내 Merchant store/coupon 정본:** 기존 Merchant key 및 `storePublicId`의 canonical mapping, store owner/account membership migration 방법과 권위 쓰기 endpoint.
2. **Consumer profile/claim link:** 인증된 `openId`와 account region/claim 단일 dong의 server-authoritative 연결. 브라우저/localStorage의 지역값 또는 GPS 좌표는 그 자체로 권한 증명이 아니다.
3. **발행 종료 대 사용 종료:** 현 DB schema에 발행 종료 필드가 없는 경로와 Root `endsOn` 기반 legacy 동작을 분리해야 한다. claim을 발행 종료 뒤까지 사용할 수 있는 정책과 canonical timestamps를 승인해야 한다.
4. **M2M 및 Admin production security:** 서비스 identity, user/admin actor binding, scopes, role, 감사 및 재인증 contract.
5. **서비스 간 public ID:** `storePublicId`와 기존 `storeId`/`accountId`/internal numeric IDs의 명시적 migration/mapping.
6. **Accounting/payment:** merchant-funded 기본 및 기존 보존 기간은 확정되어 있다. 실제 chart-of-accounts, tax/PG fee, discount eligibility, refund/reversal, 1,000원 usage fee, 월 10,000원 Merchant subscription 청구, 20% partner payout의 실제 소유자·정산 경로는 미구현 또는 추가 결정이 필요하다.
7. **Infrastructure gate:** 격리된 staging Root MySQL ID, 분리된 credentials/network, 실제 egress deny/fake endpoints, durable outbox Fake Sink, synthetic-only backup/restore 증빙 모두 검토되어야 하며 그 뒤에도 별도 Go 승인 전까지 write 금지다.

## 7. 다음 순서

1. 이 문서의 endpoint ownership, actor/M2M 인증, ID 매핑, 발행/사용 종료를 **계약 결정 초안**으로 합의한다. 불명확한 항목은 구현 가정으로 숨기지 않고 open으로 남긴다.
2. Infrastructure 담당자가 6절 7번 증빙을 제출한다. 미제출 또는 불일치는 NO-GO를 유지한다.
3. 별도 승인 이후에만 Root schema/API code draft를 추가하고, 물리 격리 확인 전에는 어떤 migration/fixture/DB write도 실행하지 않는다.
4. 별도 staging Go 승인 이후 합성 계정·쿠폰으로 lock/idempotency/race/rollback/ledger/outbox/restore 검증을 실시한다. Fake Sink만 허용하고 실 PG/SMS/알림톡 경로는 차단한다.
5. staging 통과와 운영별도 승인 전에는 live data backfill/cutover/production deployment를 하지 않는다.

## 8. 출처 및 한계

이 초안은 repository code 및 기존 2026-10-25 결정/격리 문서의 정적 검토에 기반한다. 어떠한 `DATABASE_URL`·secret 값, 실제 행 데이터, DB metadata, cloud network/egress, backup, external provider 결과도 확인하지 않았다. 따라서 특정 물리 DB 인스턴스가 서로 같거나 다르다는 사실은 별도 증거 없이 주장하지 않는다.
