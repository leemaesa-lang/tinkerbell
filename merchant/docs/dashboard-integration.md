# 팅커벨 소비자 웹 ↔ 사업자 대시보드 연동 계약

## 현재 구현 상태

소비자 웹 서버에 결제·파트너 신청·정산 계좌 변경 이벤트를 저장하는 API가 연결되어 있습니다. 각 요청은 `dashboardEvents` 이벤트 아웃박스와 업무 테이블에 함께 저장되어 중복 이벤트를 방지합니다.

- 결제: `membershipPayments`
- 영업 파트너 신청: `partnerApplications`
- 파트너 정산: `partnerSettlements`
- 모든 이벤트 추적: `dashboardEvents`

대시보드 URL `https://thinkupops-crcmn3up.manus.space`는 현재 데모 화면만 공개되어 있으므로, 대시보드가 이 tRPC API를 호출하거나 별도 서버에서 이 저장소를 조회하도록 연결해야 실제 화면에 표시됩니다.

## tRPC API

기본 URL:

```text
https://<소비자-웹-호스트>/api/trpc
```

### 1. 정회원 결제 접수

Procedure: `integration.submitMembershipPayment`

```json
{
  "eventId": "uuid-중복되지-않는-이벤트-ID",
  "clientUserId": "소비자-클라이언트-사용자-ID",
  "displayName": "민",
  "amount": 10000,
  "method": "CARD"
}
```

`method`는 `CARD`, `AUTO_DEBIT`, `BANK` 중 하나입니다. 접수 직후 상태는 `PENDING`입니다.

### 2. 영업 파트너 신청

Procedure: `integration.submitPartnerApplication`

```json
{
  "eventId": "uuid-중복되지-않는-이벤트-ID",
  "clientUserId": "소비자-클라이언트-사용자-ID",
  "displayName": "민",
  "applicantName": "홍길동",
  "phone": "010-0000-0000",
  "bank": "우리은행",
  "accountNumber": "1005-304-833774",
  "accountHolder": "홍길동",
  "bankbookFileUrl": "https://파일-저장소/통장사본.pdf"
}
```

접수 직후 상태는 `PENDING`입니다. 현재 소비자 화면은 통장 사본 파일명과 신청 정보를 입력받고, 파일 URL을 전달할 수 있도록 API 계약을 열어두었습니다. 실제 파일 URL을 사용하려면 파일 저장소 업로드 절차를 대시보드와 합의해야 합니다.

### 3. 정산 계좌 변경

Procedure: `integration.submitSettlementAccountChange`

```json
{
  "eventId": "uuid-중복되지-않는-이벤트-ID",
  "clientUserId": "소비자-클라이언트-사용자-ID",
  "displayName": "민",
  "bank": "우리은행",
  "accountNumber": "1005-304-833774",
  "accountHolder": "홍길동",
  "bankbookFileUrl": "https://파일-저장소/새통장사본.pdf"
}
```

### 4. 소비자 앱의 정산 내역 조회

Procedure: `integration.getPartnerSettlements`

입력은 `clientUserId` 문자열이며, 결과는 해당 파트너의 월별 정산 배열입니다.

```json
{
  "clientUserId": "소비자-클라이언트-사용자-ID"
}
```

결과의 `status`는 `PENDING`, `PAID`, `EXCLUDED` 중 하나입니다.

### 5. 대시보드 관리자 이벤트 조회

Procedure: `integration.listEvents`

관리자 인증이 필요합니다. 관리자 계정으로 호출하면 최근 이벤트를 반환합니다.

```json
{ "limit": 100 }
```

대시보드에서 사용하는 권장 흐름:

1. `integration.listEvents`로 신규 `PENDING` 이벤트를 조회합니다.
2. `eventType`에 따라 결제·파트너 신청·정산 계좌 변경 큐에 표시합니다.
3. 관리자 승인 또는 반려 결과를 업무 테이블에 반영합니다.
4. 파트너 정산 계산 결과를 `partnerSettlements`에 저장합니다.
5. 소비자 화면은 `integration.getPartnerSettlements`로 결과를 조회합니다.

## 이벤트 타입

- `membership.payment.submitted`
- `partner.application.submitted`
- `partner.settlement_account.changed`
- `partner.settlement_snapshot.updated`

## 상태 규칙

- 결제/파트너 신청: `PENDING` → `CONFIRMED` 또는 `REJECTED`
- 정산: `PENDING` → `PAID` 또는 `EXCLUDED`
- 이벤트 아웃박스: `PENDING` → `SENT` → `ACKNOWLEDGED`, 실패 시 `FAILED`

## 보안 주의

현재 소비자 웹의 비로그인 데모 흐름은 `clientUserId`를 브라우저 localStorage에서 생성합니다. 운영 전환 시에는 반드시 Manus 로그인 사용자 ID로 대체하고, 대시보드 관리자 조회는 `adminProcedure` 인증을 유지해야 합니다. 카드번호·CVC·계좌 비밀번호는 저장하거나 대시보드로 전달하지 않습니다.
