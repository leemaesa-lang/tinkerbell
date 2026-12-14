# Consumer 정회원 Danal Billing 구현 메모

## 확인한 Danal 자료

이 구현은 `@danalpay/javascript-sdk` 1.4.1의 호스티드 빌링 SDK를 사용한다. SDK README는 `loadDanalPaymentsSDK({ clientKey })` 초기화와 개발자 사이트를 안내하며, Billing 타입 정의는 `requestBilling`에 `paymentsMethod`, 주문 정보, 금액, 성공·실패 반환 주소를 전달하도록 정의한다. Danal 공식 문서는 등록창 호출과 필수 공통 파라미터를 설명한다.[1]

현재 Consumer UI는 `issueKeyOnly: false`, `hideAmount: false`, 서버가 제공한 10,000원 금액으로 카드 등록과 첫 결제를 함께 요청한다. Danal 공식 문서상 이 옵션은 등록과 동시에 요청 금액으로 결제하며, `issueKeyOnly: true`는 100원 승인 후 자동 취소하는 키 발급 전용 모드다.[1] 현재 코드는 100원 키 전용 흐름을 사용하지 않는다. 따라서 `[동의하고 결제하기]` 제출은 test/live 자격에 따라 실제 10,000원 거래가 될 수 있으며, 검증 중 이 버튼을 제출하지 않았다.

## 결제 흐름

1. Consumer는 자동갱신 동의를 기본 해제 상태로 두고, 사용자가 동의한 뒤 인증된 중앙 `membership.startCheckout`을 호출한다. 사용자 식별자, 금액(10,000 KRW), 주문번호 및 반환 URL은 서버가 만든다. Danal `userId`에는 20자 SHA-256 기반 가명 식별자를 사용한다.
2. Danal 호스티드 창이 카드 등록과 첫 결제를 수행한다. Consumer 앱은 카드번호, 유효기간, CVC를 직접 수집하거나 저장하지 않는다.
3. Danal의 반환 ID를 중앙 서버가 `https://one-api.danalpay.com/v1/billing/card/issue-key`에 서버 인증으로 전달해 빌링키를 회수한다.[2] 서버는 성공 결과와 주문·거래·금액을 대조하고 AES-256-GCM으로 빌링키를 암호화해 `membership_subscriptions`에 저장한다. 검증을 통과한 뒤에만 `membership_orders`와 구독 상태를 성공 처리한다.
4. 매일 03:00 UTC에 실행되는 production Heartbeat callback은 청구 예정일이 도래한 구독만 조회하고 `https://one-api.danalpay.com/billing/confirm`으로 월 10,000원을 청구한다.[3] CARD, billing key, userId, orderName, amount, merchantId, orderId를 전달한다. 청구 cycle별 고유 주문번호와 DB 상태 전이로 재시도 중복을 막는다. 거절 또는 불확정 응답은 이용기간을 늘리지 않는다.
5. `[구독 해지]`는 Danal `DELETE /v1/billing/card/{merchantId}/{billingKey}`로 빌링키를 폐기하고 다음 갱신을 막는다.[4] 이미 결제된 기간은 `periodEnd`까지 유지한다.

코드 근거는 `consumer/client/src/components/MembershipCheckoutSheet.tsx`, `server/membership/danal.ts`, `server/membership/index.ts`, `server/membership/security.ts` 및 `drizzle/0001_membership_billing.sql`이다. 실제 Danal callback/provider transaction은 실행하지 않았다. Provider-free mock 테스트는 callback 검증 후 활성화, 취소 시 빌링키 폐기와 이용기간 보존, Heartbeat 갱신을 확인한다.

## 환경 및 일정 경계

개발 Preview에서 `PAYMENT_ENVIRONMENT`가 없으면 `NODE_ENV=development`일 때만 test mode를 기본값으로 사용한다. Danal test 자격 및 암호화 키는 개발 범위에만 구성되어 있다. Production은 `PAYMENT_ENVIRONMENT=live`와 서버 측 HTTPS `DANAL_CALLBACK_BASE_URL`을 요구한다. Consumer origin이 callback origin과 다르면 그 정확한 HTTPS origin을 `CONSUMER_APP_ORIGINS`에 허용해야 한다. Production에서는 요청 본문이 전달한 callback host를 신뢰하지 않는다.

Preview callback 허용은 중앙 API 포트 3000과 Consumer 포트 3001 또는 Preview 포트 8328이 동일한 Manus workspace 호스트일 때만 가능하다. 개발 프로세스는 production을 대상으로 하는 Heartbeat job을 등록하지 않는다. 코드는 published production의 `PAYMENT_ENVIRONMENT=live`에서만 일일 갱신 작업을 등록한다. 현재 Heartbeat 목록은 비어 있고 production 자격 및 callback/Consumer origin이 준비되지 않았다. 확인한 게시 도메인은 Site Unavailable 응답을 반환해 운영 origin도 확정하지 않았다.

`0001_membership_billing.sql`은 Manus 관리형 MySQL에 적용했으며, membership 구독·주문·일정 테이블을 읽기 전용으로 확인했다. Root 타입 검사/build와 전체 63개 테스트, Consumer 타입 검사/build와 전체 325개 테스트가 통과했다. 결제창 제출·Danal 테스트 청구·실청구는 실행하지 않았다. Production 자격/origin과 Heartbeat live schedule이 없으므로 provider E2E는 아직 미검증이다.

## References

[1]: https://developers.danalpay.com/reference/billing/add "Danal Billing Registration Guide"
[2]: https://developers.danalpay.com/reference/billing/issue-key "Danal Billing Key Issuance Guide"
[3]: https://developers.danalpay.com/reference/billing/confirm "Danal Billing Confirmation Guide"
[4]: https://developers.danalpay.com/reference/billing/remove-key "Danal Billing Key Revocation Guide"
