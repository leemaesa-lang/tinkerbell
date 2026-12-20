# 다날 본인인증 사전 준비

현재 프로젝트에는 포트원/다날 계약 전에도 진행할 수 있는 본인인증 준비 계층이 들어 있습니다. 사용자가 휴대폰 번호 변경 화면에서 필수 동의를 하면 `identityVerifications`에 `PENDING` 요청이 생성되고, `identityConsents`에 동의 종류·정책 버전·수집 시각·해시된 요청 IP·사용자 에이전트가 저장됩니다.

## 현재 준비된 범위

| 영역 | 준비 상태 |
|---|---|
| 본인인증 요청 ID·상태 | `identityVerifications`에 `PENDING`, `VERIFIED`, `FAILED`, `EXPIRED` 저장 |
| 제공기관 구분 | `DANAL` 고정 enum으로 저장 |
| 필수 동의 기록 | 본인인증, 휴대폰 번호, 프로필 개인화, 미성년자 보호 동의 저장 |
| 연령 정책 | 생년월일을 서버에서 계산해 `UNDER_14`, `TEEN`, `TWENTIES` 등 연령대로 변환 |
| 미성년자 정책 | `isMinor`로 서버 계산 |
| 중복가입 기준 준비 | CI·DI는 원문 대신 HMAC 해시 저장 |
| 사용자 표시 | 이름·성별 라벨·연령대·미성년자 여부만 공개 응답으로 제공 |
| 운영 전환 | 포트원 검증 결과를 `applyIdentityVerificationResult`에 주입하는 구조 준비 |

현재 화면의 `123456` 인증번호는 **다날 연결 전 미리보기용 테스트 흐름**입니다. 실제 서비스에서 이를 인증 성공으로 사용하면 안 되며, 운영 빌드에서는 포트원 SDK/API 결과 확인 후 서버에서만 `VERIFIED`로 전환해야 합니다.

## 다날·포트원 신청 후 필요한 최소 작업

다날/포트원 계약이 완료되면 CPID, 채널 키, API 인증 정보, 운영 URL을 환경변수로 입력하고 실제 포트원 본인인증 요청을 SDK 또는 API 방식으로 교체합니다. 포트원 결과의 provider verification ID, 이름, 성별, 생년월일, 필요 승인된 추가 정보, CI/DI를 서버 검증 후 `applyIdentityVerificationResult`에 전달하면 됩니다. 클라이언트가 보낸 이름·성별·연령을 신뢰하거나 직접 `VERIFIED`로 바꾸면 안 됩니다.

전화번호·통신사·내외국인 정보를 추가로 받으려면 다날에 별도 신청이 필요합니다. 신청 시 상호명, 사업자번호, 다날 CPID, 서비스 URL, 개인정보처리방침 URL, 업종, 필요 사유를 준비합니다.

## 운영 점검

- 운영 환경에는 `IDENTITY_HASH_SECRET`를 별도 비밀값으로 설정합니다. 없으면 기존 `JWT_SECRET`을 fallback으로 사용합니다.
- 개인정보처리방침과 동의서의 항목·목적·보유기간을 실제 수집 항목과 일치시킵니다.
- 인증 결과 원문·CI·DI·전화번호를 로그에 출력하지 않습니다.
- 운영 환경에서는 테스트 인증번호 분기를 제거하고 포트원 서버 검증 결과만 사용합니다.
- 계정 연결은 인증기관 식별값을 기준으로 처리하고, 중복 가입을 허용하지 않습니다.

## 공식 참고

- [포트원 휴대폰 본인인증 추가 정보 취득방법](https://help.portone.io/content/cellphone-identity-verification)
- [포트원 다날 본인인증 개발자 문서](https://developers.portone.io/opi/ko/integration/pg/v2/danal-identity-verification?v=v2)
