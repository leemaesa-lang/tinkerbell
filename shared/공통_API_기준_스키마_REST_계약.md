# 공통 API 기준 스키마와 REST 계약

이 문서는 현재 사업자 앱·소비자 앱·본사 대시보드 프로젝트에 구현되어 있는 공통 데이터 스키마, `/api/v1` REST 계약, tRPC 계약, 인증 방식, 개발 Preview와 운영 전환의 차이를 정리한 문서다.

현재 계약은 OpenAPI/Swagger 파일이 아니라 Markdown 문서, TypeScript DTO, Drizzle 스키마, 실제 Express 라우트로 구성되어 있다.

## 1. 기준 파일

### REST 계약 문서

`docs/integration-contract.md`

소비자 앱·사업자 앱·본사 대시보드가 공유하는 `/api/v1` 계약의 목적, enum, 인증, 소비자 쿠폰 API, 발급·사용·예약 흐름, 개발 fallback 정책을 설명한다.

### 공통 TypeScript DTO

`shared/integration-contract.ts`

공통 enum과 요청·응답 타입을 정의한다.

주요 타입:

- `ConsumerCouponDto`
- `UserCouponDto`
- `CampaignApplicationDto`
- `OrderDto`
- `ReservationDto`
- `ClaimCouponRequest`
- `UseUserCouponRequest`
- `CreateOrderRequest`
- `CreateReservationRequest`
- `ApiErrorBody`

### 공통 데이터베이스 스키마

`shared/db-schema.ts`

주요 테이블:

- `users`
- `merchants`
- `coupons`
- `user_coupons`
- `orders`
- `reservations`
- `deposit_ledgers`
- `audit_logs`

### PostgreSQL 초기 마이그레이션

`drizzle/migrations/0001_consumer_shared_contract.sql`

공통 데이터 모델을 PostgreSQL에 생성하기 위한 초기 DDL이다. 현재 Sandbox에서는 운영 DB나 staging DB에 적용하지 않았다.

### 실제 REST 서버 라우트

`server/consumer-api.ts`

Express Router로 구현된 실제 소비자·사업자 호환 REST 라우트다. 서버 진입점에서 `/api/v1` 아래에 연결된다.

### 소비자 클라이언트 API 어댑터

`client/src/lib/consumer-api.ts`

소비자 앱이 `/api/v1` REST 라우트를 호출하는 공통 어댑터다.

### 공통 외부 API 어댑터

- `client/src/lib/dangam-coupons/shared/api.ts`
- `client/src/lib/dangam-coupons/shared/createDangamApi.ts`

운영 호스트 연결, Bearer access token, SSE 쿠폰 변경 이벤트를 다룬다.

## 2. 공통 enum

| enum | 값 |
|---|---|
| `CouponStatus` | `ACTIVE`, `PAUSED`, `SOLD_OUT`, `EXPIRED` |
| `UsageType` | `VISIT`, `PICKUP`, `RESERVATION` |
| `UserCouponStatus` | `ACTIVE`, `USED`, `EXPIRED`, `RETURNED` |
| `OrderStatus` | `PENDING`, `CONFIRMED`, `REJECTED`, `COMPLETED` |
| `DepositLedgerType` | `COUPON_USE_DEBIT`, `COUPON_ISSUE_LOCK`, `COUPON_REFUND` |

## 3. 핵심 DTO

### 3.1 `ConsumerCouponDto`

```ts
export type ConsumerCouponDto = {
  couponId: string;
  merchantId: string;
  merchantName: string;
  branchName: string;
  address: string;
  phone: string;
  businessHours: BusinessHoursDto;
  closedDay: string;
  title: string;
  originalPrice: number;
  discountPrice: number;
  discountRate: number;
  usageType: UsageType;
  targetRadiusKm: number;
  latitude?: number;
  longitude?: number;
  targetDongs: string[];
  remainingQuantity: number;
  status: CouponStatus;
  publishedAt?: string;
  usageStartDate?: string;
  usageEndDate?: string;
  imageUrl?: string;
  storeImageUrl?: string;
  mediaUrl?: string;
  videoUrl?: string;
  mediaType?: string;
};
```

쿠폰 대표 이미지와 매장 이미지가 분리되어 있으며, 지역 필터는 `targetDongs`와 `targetRadiusKm`를 사용한다.

### 3.2 `UserCouponDto`

```ts
export type UserCouponDto = {
  id: string;
  couponId: string;
  userId: string;
  status: UserCouponStatus;
  visitDate?: string;
  pickupTime?: string;
  partySize?: number;
  coupon: ConsumerCouponDto;
  createdAt: string;
};
```

### 3.3 예약·주문 DTO

```ts
export type OrderDto = {
  id: string;
  userCouponId: string;
  usageType: UsageType;
  status: OrderStatus;
  requestedAt: string;
};

export type ReservationDto = OrderDto & {
  visitDate: string;
  visitTime: string;
  partySize: number;
};
```

방문 시간은 문자열로 전달하며, 화면에서는 24시간 기준 30분 단위 선택값을 사용할 수 있다.

## 4. 인증 계약

현재 개발 Preview에서는 임시 사용자 식별을 위해 다음 헤더 fallback이 존재한다.

```http
x-user-id: demo-user-1
x-user-tier: FREE
```

이 방식은 개발 Preview용이다. 운영 환경에서는 클라이언트가 임의로 보낸 사용자 ID를 신뢰하지 않고, 서버에서 검증한 세션 또는 JWT subject를 사용자 ID로 사용해야 한다.

공통 외부 API 어댑터는 다음 인증 방식을 사용한다.

```http
Authorization: Bearer <short-lived-access-token>
```

공통 API 어댑터는 `x-user-*` 헤더를 운영 연결에 사용하지 않는다.

## 5. 소비자 REST 계약

모든 소비자 REST 경로의 기본 접두사는 다음과 같다.

```text
/api/v1
```

### 5.1 활성 쿠폰 피드

```http
GET /api/v1/consumer/coupons?dong=&category=&usageType=&memberOnly=
```

응답 봉투:

```json
{
  "data": [
    {
      "couponId": "coupon-id",
      "merchantId": "store-id",
      "merchantName": "매장명",
      "branchName": "본점",
      "address": "도로명 주소",
      "phone": "전화번호",
      "businessHours": {
        "open": "09:00",
        "close": "22:00"
      },
      "closedDay": "월요일",
      "title": "쿠폰 제목",
      "originalPrice": 10000,
      "discountPrice": 5000,
      "discountRate": 50,
      "usageType": "VISIT",
      "targetRadiusKm": 3,
      "targetDongs": ["산본1동"],
      "remainingQuantity": 20,
      "status": "ACTIVE"
    }
  ]
}
```

### 5.2 쿠폰 발급

```http
POST /api/v1/consumer/coupons/:couponId/claim
```

요청 본문:

```json
{
  "visitDate": "2026-12-20",
  "pickupTime": "14:00",
  "partySize": 2
}
```

중복 요청 방지를 위해 `Idempotency-Key` 헤더를 사용한다.

```http
Idempotency-Key: coupon-id-request-id
```

서버는 다음을 처리한다.

- 쿠폰 상태 확인
- 남은 수량 확인
- 재고 차감
- 사용자별 발급 조건 확인
- 월별 발급 제한 확인
- 회원 전용 쿠폰 확인
- 발급 결과 저장

### 5.3 사용자 쿠폰함

```http
GET /api/v1/consumer/me/coupons
```

### 5.4 쿠폰 반환

```http
POST /api/v1/consumer/user-coupons/:id/return
```

### 5.5 쿠폰 사용·PIN·QR 검증

```http
POST /api/v1/consumer/user-coupons/:id/use
```

PIN 방식:

```json
{
  "pin": "1234",
  "usageType": "PICKUP",
  "verificationMethod": "MERCHANT_PIN"
}
```

QR 방식:

```json
{
  "qrToken": "qr-token",
  "usageType": "VISIT",
  "verificationMethod": "QR"
}
```

운영 구조에서는 검증 성공 시 사용자 쿠폰 상태 변경, 사업자 예치금 차감, 예치금 원장 기록, 감사 로그 기록을 하나의 서버 트랜잭션으로 처리해야 한다.

### 5.6 포장·방문 주문

```http
POST /api/v1/consumer/orders
```

요청:

```json
{
  "userCouponId": "user-coupon-id",
  "usageType": "PICKUP"
}
```

### 5.7 방문 예약

```http
POST /api/v1/consumer/reservations
```

요청:

```json
{
  "userCouponId": "user-coupon-id",
  "usageType": "RESERVATION",
  "visitDate": "2026-12-20",
  "visitTime": "14:00",
  "partySize": 2
}
```

사업자 앱이 예약 상태를 `CONFIRMED`, `REJECTED`, `COMPLETED`로 변경하고 소비자 앱이 같은 리소스를 재조회하는 구조를 기준으로 한다.

### 5.8 체험단 목록

```http
GET /api/v1/consumer/me/campaigns
```

## 6. 사업자 호환 REST 라우트

현재 사업자 쿠폰 발행과 소비자 공유를 위해 다음 호환 라우트가 구현되어 있다.

```http
GET    /api/v1/stores/:storeId/coupons
POST   /api/v1/stores/:storeId/coupons
POST   /api/v1/coupons/:couponId/publish
PATCH  /api/v1/coupons/:couponId
POST   /api/v1/coupons/:couponId/status
POST   /api/v1/coupons/:couponId/quantity
POST   /api/v1/coupons/:couponId/end
POST   /api/v1/coupons/:couponId/archive
POST   /api/v1/stores/:storeId/redemptions
```

현재 호환 라우트는 개발용 공유 저장소와 Preview bridge의 성격이 있다. 운영 사업자 API로 전환하기 전에는 다음 검증이 필요하다.

- 사업자 인증 주체 확인
- 매장 소유권 확인
- 매장별 tenant 권한 확인
- 요청의 `storeId`를 클라이언트 값만으로 신뢰하지 않기
- 상태 변경 권한 확인
- 사업자 감사 로그 기록
- 중복 발행·중복 사용 방지

## 7. 오류 응답 계약

모든 REST 오류는 다음 형식을 기준으로 한다.

```json
{
  "error": {
    "code": "SOLD_OUT",
    "message": "쿠폰이 모두 소진되었습니다.",
    "details": {}
  }
}
```

정의된 오류 코드는 다음과 같다.

```text
UNAUTHENTICATED
AUTH_REQUIRED
NOT_FOUND
SOLD_OUT
MEMBER_ONLY
MONTHLY_CLAIM_LIMIT
INVALID_PIN
INVALID_STATUS
VALIDATION_ERROR
INTERNAL_ERROR
```

## 8. 공통 데이터베이스 구조

### 사용자

`users`

- 사용자 ID
- 휴대폰
- 이름
- 행정동
- 회원 여부
- 생성·수정 시각

### 사업자

`merchants`

- 사업자 또는 매장 ID
- 매장명
- 지점명
- 도로명 주소
- 전화번호
- 영업시간
- 휴무일
- 사용 가능 예치금
- 잠금 예치금

### 쿠폰

`coupons`

- 쿠폰 ID
- 사업자 ID
- 제목
- 정상가
- 할인가
- 할인율
- 사용 유형
- 대상 반경
- 대상 행정동
- 남은 수량
- 상태
- 회원 전용 여부

### 사용자 쿠폰

`user_coupons`

- 사용자 쿠폰 ID
- 사용자 ID
- 쿠폰 ID
- 상태
- 방문 날짜
- 픽업 시간
- 방문 인원
- 검증 PIN hash
- 사용 시각

### 주문·예약

`orders`, `reservations`

- 사용자 쿠폰 연결
- 사용 유형
- 방문 날짜·시간
- 방문 인원
- 상태

### 예치금 원장

`deposit_ledgers`

- 사업자 ID
- 사용자 쿠폰 연결
- 원장 타입
- 금액
- 처리 후 잔액
- 생성 시각

### 감사 로그

`audit_logs`

- 행위자
- 작업 종류
- 대상 타입
- 대상 ID
- 메타데이터
- 생성 시각

## 9. tRPC 계약

쿠폰 REST와 별도로 채팅·미디어·통합 이벤트는 tRPC를 사용한다.

기준 파일:

- `server/routers.ts`
- `server/integration-router.ts`
- `client/src/lib/trpc.ts`

주요 영역:

```text
auth
media
communication
integration
```

채팅 관련 절차:

```text
communication.joinRoom
communication.listRooms
communication.listMessages
communication.sendMessage
communication.leaveRoom
communication.markRead
```

통합 이벤트에는 체험단·예약·결제·파트너 관련 이벤트 절차가 포함되어 있다.

## 10. 이벤트·SSE 계약

공통 API 어댑터는 쿠폰 변경 SSE를 받을 수 있다.

```http
GET /api/events
Accept: text/event-stream
Authorization: Bearer <short-lived-access-token>
```

이벤트 예시:

```text
event: coupon
data: {"action":"published","couponId":"coupon-id","storeId":"store-id","at":"2026-12-20T10:00:00.000Z"}
```

SSE는 화면 데이터를 직접 진실 공급원으로 사용하지 않는다. 이벤트를 받으면 소비자 앱이 canonical REST API를 다시 조회해 최신 데이터를 반영한다.

## 11. 개발 Preview와 운영 전환

개발 Preview에서는 다음 fallback이 존재할 수 있다.

- `API_DEV_FALLBACK=true`
- 메모리 repository
- 테스트용 사용자 ID
- 테스트용 PIN `1234`

운영에서는 다음을 사용해야 한다.

- 서버 세션 또는 검증된 JWT
- PostgreSQL과 Drizzle migration
- 서버 측 tenant 권한 검증
- 쿠폰 발급·수량 차감·월별 제한의 DB 트랜잭션
- PIN 평문 미저장
- 영구 채팅 저장소
- 감사 로그
- 운영용 access token과 issuer·audience 검증

## 12. 현재 계약의 부족한 부분

현재 공통 계약은 존재하지만 다음 항목은 추가 정리가 필요하다.

1. OpenAPI 또는 Swagger 파일이 없다.
2. REST DTO는 TypeScript로 정의되어 있으나 JSON Schema가 자동 생성되지 않는다.
3. 사업자 호환 라우트의 요청·응답 DTO가 모든 경로에 완전히 문서화되어 있지 않다.
4. 모든 사업자 라우트에 매장별 tenant 권한 검증이 완성된 상태는 아니다.
5. 개발 Preview에는 `x-user-id` fallback과 메모리 저장소가 남아 있다.
6. 신규 쿠폰 발급 경로와 레거시 호환 경로가 함께 존재한다.

신규 표준 경로:

```text
POST /api/v1/consumer/coupons/:couponId/claim
```

레거시 호환 경로:

```text
POST /api/v1/coupons/:couponId/claims
```

7. 운영용 인증 issuer, audience, 앱 간 token binding이 하나의 문서로 최종 고정되어 있지 않다.
8. REST와 tRPC 계약을 한 파일에서 통합적으로 배포하는 계약 패키지가 없다.

## 13. 현재 상태 판정

| 항목 | 상태 |
|---|---|
| 공통 TypeScript DTO | 구현됨 |
| Drizzle 데이터 스키마 | 구현됨 |
| 초기 PostgreSQL DDL | 파일 존재 |
| 소비자 쿠폰 REST | 구현됨 |
| 사업자 쿠폰 호환 REST | 구현됨, 운영 권한 보강 필요 |
| tRPC 채팅·통합 계약 | 구현됨 |
| 오류 응답 형식 | 구현됨 |
| OpenAPI/Swagger | 없음 |
| 운영 tenant 권한 전체 적용 | 미완료 |
| 운영 DB 연결 | 현재 작업에서 수행하지 않음 |
| 운영 API 배포 | 현재 작업에서 수행하지 않음 |

정확한 결론은 다음과 같다.

> 공통 TypeScript 스키마와 REST 계약은 이미 있고, 개발 Preview 연동도 구현되어 있다. 다만 OpenAPI 기반의 단일 운영 계약과 완성된 사업자 tenant 권한 계약은 아직 추가 정리가 필요한 상태다.

이번 문서 작성과 확인에서는 소스와 계약 파일만 읽었으며, 운영 API·스테이징 API·데이터베이스·배포는 변경하지 않았다.
