# Tinkerbell 사업자 외부 API 인터페이스 v1

## 범위

`client/src/api/`는 사업자 앱과 향후 통합 관리자 대시보드가 사용할 typed REST client와 local mock adapter입니다. 이 계약은 중앙 서버와 데이터를 주고받기 위한 규격이며, **외부 중앙 서버 자체를 이 프로젝트가 새로 배포하거나 기존 tRPC/DB를 자동으로 공유하게 만들지는 않습니다.** 서버 주소와 실제 사업자 access-token 발급 계약이 연결되기 전에는 browser localStorage mock만 사용합니다. 기존 화면·Demo Mode는 별도 데이터 키를 사용하며 이 모듈이 덮어쓰지 않습니다.

## 인증·운영 규칙

- 원격 요청은 `Authorization: Bearer <short-lived access token>`으로 인증하고, 브라우저에서는 `createBusinessApi({ getAccessToken })`에 런타임 token provider를 주입합니다. 정적 user token을 `.env`나 `VITE_*` 변수에 넣지 않습니다.
- JSON 요청은 `/v1` 경로, `X-Tinkerbell-App: business`, `X-Api-Version: 1`을 사용합니다. 생성·마감·사용 완료·메시지 요청은 개인정보를 포함하지 않는 UUID v4 `Idempotency-Key`를 보냅니다.
- `VITE_API_BASE_URL`이 비면 mock mode입니다. remote mode에서는 network/HTTP 5xx만 `VITE_API_MOCK_FALLBACK=true`일 때 mock으로 전환합니다. 400/401/403 같은 유효성·권한 오류와 2xx지만 schema 검증에 실패한 응답은 실제 오류로 반환하여 mock 데이터로 숨기지 않습니다. 원격 mutation 응답이 유실된 경우 local fallback과 중앙 서버 상태가 달라질 수 있으므로 실제 화면은 `getMode()`를 표시하고 재동기화해야 합니다.
- mock mode는 기존 사업자 Demo Mode와 충돌하지 않도록 `tinkerbell-business-api-mock-v1` 별도 키를 사용합니다. 외부 host는 `mockAdapter`로 기존 앱 상태를 주입할 수 있습니다. PIN은 브라우저 Web Crypto PBKDF2-HMAC-SHA256(매장별 임의 salt, 120,000회)로 비교·저장하며, 테스트 PIN `1234`는 mock 전용입니다. 이 mock PIN은 production 인증 수단이 아닙니다. SMS/알림톡 mock은 실제 발송을 하지 않고 수신번호를 저장하지 않습니다.
- PIN 사용 mock은 1,000원 사용료 정보를 `not_connected`로 기록하지만 실제 예치금 차감·결제하지 않습니다. 정회원 상태는 월 10,000원 규격으로, 파트너 정산은 20% 규격으로 반환하지만 mock은 실제 구독·송금 처리를 하지 않습니다. PG·다날과 CoolSMS/알림톡 실연동은 중앙 서버에서 보안 자격을 설정하고 provider adapter를 구현한 후에만 가능합니다.
- 사업자 access token은 서버가 계정·매장 membership, role, 토큰 만료 및 철회를 확인해 발급해야 합니다. 이 client에는 token 발급·회원 인증 로직이 포함되지 않습니다.
- 응답 envelope와 coupon/status/date/금액/disclaimer/수수료율 필드는 런타임 검사합니다. 형식이 잘못된 성공 응답은 `502 invalid_response`로 처리하고 remote data를 typed DTO로 무검증 캐스팅하지 않습니다. 오류의 `requestId`가 upstream에서 누락되면 client가 local request ID를 생성합니다.

## Endpoint 규격

| Method | Path | 목적 |
|---|---|---|
| GET | `/v1/business/stores/{storeId}/coupons` | 매장의 쿠폰 조회 |
| POST | `/v1/business/stores/{storeId}/coupons` | 멱등 쿠폰 생성 (`draft` 시작; 지역 코드, 반경 1/5/10/15km, 자동 발송 3/4/5배, 성별·연령 조건 포함) |
| PATCH | `/v1/business/stores/{storeId}/coupons/{couponId}/status` | `active`/`paused` 전환 |
| POST | `/v1/business/stores/{storeId}/coupons/{couponId}/close` | 쿠폰 마감 |
| GET | `/v1/business/stores/{storeId}/coupon-usages?period=YYYY-MM` | 쿠폰 사용 내역 |
| POST | `/v1/business/stores/{storeId}/pin/verify` | Store PIN 검증. PIN 원문은 TLS 요청 본문에서만 전송하고 로그에 남기지 않음 |
| POST | `/v1/business/stores/{storeId}/coupon-redemptions` | claim 및 PIN 검증 후 사용 완료. 멱등성 필요 |
| GET | `/v1/business/accounts/{accountId}/subscription` | 월 10,000원 정회원 구독 상태 조회 |
| GET | `/v1/business/stores/{storeId}/partner-settlements?period=YYYY-MM` | 구독 수익의 파트너 20% 정산 조회 |
| POST | `/v1/notifications/sms` | 중앙 서버에 SMS 발송 요청 |
| POST | `/v1/notifications/alimtalk` | 중앙 서버에 알림톡 템플릿 발송 요청 |

성공 응답은 `{ "data": ... }`, 오류 응답은 `{ "error": { "code", "message", "requestId" } }` 형태입니다. 매장·계정 ID는 opaque ID이며, 다른 사업자/매장 ID 접근은 서버가 403으로 거부해야 합니다. PIN/전화번호/사업자번호를 앱 로그, URL, idempotency key에 포함하면 안 됩니다.

### 사용 완료 및 1,000원 과금 규칙

`coupon-redemptions` 성공은 쿠폰 사용 완료와 사용 내역을 단일 서버 작업으로 기록해야 합니다. 사용료는 성공한 사용 1건당 `1000 KRW`이며, 응답 `usageFee.status`는 `charged`, `not_connected`, `failed` 중 하나입니다. 이번 client의 local mock은 항상 `not_connected`를 반환하며 PG·다날 실결제를 호출하지 않습니다. 같은 `Idempotency-Key` 재요청은 같은 redemption을 반환하고 중복 사용·중복 과금을 만들면 안 됩니다.

### 구독·파트너 정산

정회원 구독 조회는 `monthlyFeeKrw: 10000`을 명세 값으로 반환합니다. `billingProvider: none` 또는 `status: not_connected`는 결제 연동 전 상태입니다. 파트너 정산 응답의 `commissionPercent: 20`은 정산 규칙이며, 실 송금/청구는 이 브라우저 모듈이 수행하지 않습니다.

### SMS 및 알림톡

browser는 중앙 API에 template code, 필요한 변수, `consentVersion: v1`, E.164 수신번호를 TLS로 전달합니다. 실제 CoolSMS API key/secret은 중앙 서버의 protected secret store에만 있어야 합니다. arbitrary marketing 발송이나 인증 동의를 우회해서는 안 됩니다. provider 자격이 없거나 API URL이 비어 있으면 local mock은 `mock_accepted`만 반환하며 실제 문자를 보내지 않습니다.

## 환경 변수

루트 `.env.example`을 복사해 사용합니다. `VITE_API_BASE_URL`, `VITE_API_MOCK_FALLBACK`만 browser-safe 설정입니다. `API_SERVICE_TOKEN`, `SMS_API_KEY`, `SMS_API_SECRET`, sender 및 Alimtalk 값은 server-side 전용이며, 이 값을 실제 서비스에서 사용하려면 중앙 서버 secret manager에 설정합니다. 이 저장소에는 실제 자격증명을 기록하지 않습니다.

상세 request/response schema는 [`openapi-business-v1.yaml`](./openapi-business-v1.yaml)에 있습니다.
