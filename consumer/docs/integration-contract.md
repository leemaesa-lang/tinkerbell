# 단감 공통 데이터 연동 계약

> **DEPRECATED / ARCHIVED - Root MySQL 기준 — 적용 금지.** 이 문서는 과거 PostgreSQL/Drizzle 연동 초안이며 현재 앱의 활성 API·DB 계약이 아니다. Root MySQL이 목표 SSoT다. 아래 PostgreSQL schema/DDL을 PostgreSQL migration runner로 실행하거나 Root, shared, staging, production DB에 적용하지 않는다. 원본 초안 파일은 역사 참조를 위해 보존한다.

## 목적

이 문서는 소비자 앱·사업자 앱·본사 대시보드가 공유 PostgreSQL/Drizzle 모델을 사용하도록 제안했던 과거 설계 초안이다. 이 설명은 현재 런타임이나 실제 데이터 저장 경로에 대한 진술이 아니며, 현재 SSoT·목표 계약과 혼동하지 않는다.

## 공통 enum

| enum | 값 |
|---|---|
| `CouponStatus` | `ACTIVE`, `PAUSED`, `SOLD_OUT`, `EXPIRED` |
| `UsageType` | `VISIT`, `PICKUP`, `RESERVATION` |
| `UserCouponStatus` | `ACTIVE`, `USED`, `EXPIRED`, `RETURNED` |
| `OrderStatus` | `PENDING`, `CONFIRMED`, `REJECTED`, `COMPLETED` |
| `DepositLedgerType` | `COUPON_USE_DEBIT`, `COUPON_ISSUE_LOCK`, `COUPON_REFUND` |

과거 초안의 타입 위치는 [`shared/integration-contract.ts`](../shared/integration-contract.ts), PostgreSQL Drizzle schema 후보는 [`shared/db-schema.ts`](../shared/db-schema.ts)였다. 이 경로는 현행 Root MySQL schema가 아니며 migration 기준으로 사용하지 않는다. Root 목표 schema는 저장소 최상위 `drizzle/schema.ts`에서 관리한다.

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

## 과거 개발 fallback 정책 기록 (현행 정책 아님)

- 아래 fallback 관련 설명은 당시 초안의 기록일 뿐 현행 운영 지침이 아니다. Consumer production Fail-Closed 패치(`a2877b0`) 이후 DB 부재·쿼리 오류는 memory repository로 fallback하지 않는다.
- 이 문서의 `API_DEV_FALLBACK` 또는 `DATABASE_URL` 표기는 PostgreSQL 초안이나 migration runner를 실행할 권한을 부여하지 않는다.

## 데이터베이스

[`drizzle/migrations/0001_consumer_shared_contract.sql`](../drizzle/migrations/0001_consumer_shared_contract.sql)은 **DEPRECATED / ARCHIVED PostgreSQL 초안이며 실행 금지**다. `DATABASE_URL`을 설정하거나 PostgreSQL migration runner로 적용하지 말고, Root/shared/staging/production DB에 전달하지 않는다. 2026-10-25 정적 조사에서 이 SQL의 active runtime/build/CI/Consumer MySQL migration-journal 실행 경로는 확인되지 않았지만, 문서 참조와 `pg` 패키지 의존성은 남아 있다. 어떤 실제 DB에 과거 적용됐는지는 조사하지 않았다.
