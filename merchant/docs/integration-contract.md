# 단감 공통 데이터 연동 계약

## 목적

소비자 앱·사업자 앱·본사 대시보드는 동일한 PostgreSQL/Drizzle 데이터 모델과 `/api/v1` REST 계약을 사용한다. 화면의 coupon mock/localStorage는 데이터 원천이 아니며, 소비자 쿠폰 피드·쿠폰 발급·사용 검증은 API 응답을 진실 공급원으로 사용한다.

## 공통 enum

| enum | 값 |
|---|---|
| `CouponStatus` | `ACTIVE`, `PAUSED`, `SOLD_OUT`, `EXPIRED` |
| `UsageType` | `VISIT`, `PICKUP`, `RESERVATION` |
| `UserCouponStatus` | `ACTIVE`, `USED`, `EXPIRED`, `RETURNED` |
| `OrderStatus` | `PENDING`, `CONFIRMED`, `REJECTED`, `COMPLETED` |
| `DepositLedgerType` | `COUPON_USE_DEBIT`, `COUPON_ISSUE_LOCK`, `COUPON_REFUND` |

정식 타입은 [`shared/integration-contract.ts`](../shared/integration-contract.ts), Drizzle 스키마는 [`shared/db-schema.ts`](../shared/db-schema.ts)에 둔다.

## 인증

현재 Preview는 `x-user-id: demo-user-1` 헤더로 로그인 사용자를 시뮬레이션한다. 실제 환경에서는 인증 미들웨어가 세션/JWT에서 user id를 주입하고 클라이언트가 임의의 user id를 보낼 수 없도록 한다.

## 소비자 API

### 활성 쿠폰 피드

`GET /api/v1/consumer/coupons?dong=&category=&usageType=&memberOnly=`

응답 `data[]`의 필드: `couponId`, `merchantId`, `merchantName`, `branchName`, `address`, `phone`, `businessHours`, `closedDay`, `title`, `originalPrice`, `discountPrice`, `discountRate`, `usageType`, `targetRadiusKm`, `targetDongs`, `remainingQuantity`, `status`.

### 쿠폰 발급

`POST /api/v1/consumer/coupons/:couponId/claim`

```json
{ "visitDate": "2026-10-07", "pickupTime": "14:00", "partySize": 2 }
```

서버는 재고 차감과 발급을 한 트랜잭션으로 처리하고, 동일 사용자가 같은 `merchantId`의 쿠폰을 한 달에 한 번만 받을 수 있도록 차단한다. 실패 코드: `SOLD_OUT`, `MEMBER_ONLY`, `MONTHLY_CLAIM_LIMIT`.

### 쿠폰 사용/PIN·QR 검증

`POST /api/v1/consumer/user-coupons/:id/use`

```json
{ "pin": "1234", "usageType": "PICKUP" }
```

또는 `qrToken`을 전송한다. 서버 트랜잭션은 검증, `user_coupons.status = USED`, 점주 예치금 `-1000`, `deposit_ledgers` 기록, `audit_logs` 기록을 원자적으로 처리한다. `usageType`은 `VISIT`, `PICKUP`, `RESERVATION` 중 하나여야 한다.

### 포장/예약

- `POST /api/v1/consumer/orders` → 포장/방문 주문, 상태 `PENDING`
- `POST /api/v1/consumer/reservations` → 예약, 상태 `PENDING`
- 사업자 앱이 상태를 `CONFIRMED`, `REJECTED`, `COMPLETED`로 변경하고 같은 리소스를 소비자 앱이 재조회한다.

### 로그인 사용자 데이터

- `GET /api/v1/consumer/me/coupons`
- `GET /api/v1/consumer/me/campaigns`

## 개발 fallback 정책

- `API_DEV_FALLBACK=true`인 개발 Preview에서만 메모리 repository seed를 사용한다.
- 운영 환경에서는 `DATABASE_URL`과 Drizzle migration이 필수이며 fallback을 켜지 않는다.
- fallback seed의 PIN은 테스트 전용 `1234`이다. 운영에서는 평문 PIN을 저장하지 않고 hash/검증 서비스로 교체한다.

## 데이터베이스

초기 DDL은 [`drizzle/migrations/0001_consumer_shared_contract.sql`](../drizzle/migrations/0001_consumer_shared_contract.sql)이다. 실행 전 `DATABASE_URL`을 설정하고 PostgreSQL migration runner로 적용한다. 현재 Sandbox에는 연결된 PostgreSQL 인스턴스가 없으므로 Preview 검증은 명시적인 `API_DEV_FALLBACK=true`로 수행한다.
