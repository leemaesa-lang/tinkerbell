# Consumer 휴대폰 본인확인 연동 기준

## 선택된 방식

소비자 가입과 로그인은 다날 휴대폰 본인확인과 PortOne V2만 사용한다. 브라우저에서는 공식 `@portone/browser-sdk/v2`의 `PortOne.requestIdentityVerification()`을 호출하고, 모바일 redirect가 끝나면 `identityVerificationId`를 중앙 서버에 전달한다. 이 ID는 조회 키일 뿐 인증 결과가 아니다. 중앙 서버가 PortOne REST API로 해당 인증 건을 다시 조회하고 `status === "VERIFIED"`를 확인한 경우에만 계정과 세션을 발급한다.

서버는 짧은 만료시간과 브라우저 HttpOnly challenge cookie로 본인확인 ID를 묶는다. 클라이언트가 보낸 이름·전화번호·성별·생년월일·성공 플래그를 인증 근거로 신뢰하지 않는다. 인증 실패 또는 만료 시 세션을 만들지 않는다.

## SDK 및 서버 확인 계약

1. 서버가 예측 불가능한 `identityVerificationId`와 일회용 challenge를 만들고, 설정된 Store ID와 다날 Channel Key를 브라우저에 전달한다.
2. 브라우저가 `PortOne.requestIdentityVerification({ storeId, identityVerificationId, channelKey, redirectUrl, forceRedirect: true })`를 호출한다. 모바일 redirect callback에는 `identityVerificationId`가 쿼리로 돌아올 수 있다.
3. 중앙 서버가 `GET https://api.portone.io/identity-verifications/{identityVerificationId}`를 호출하고 `Authorization: PortOne <API Secret>` 헤더를 사용한다. 응답 상태가 `VERIFIED`인지, 반환된 채널이 설정된 다날 identity channel인지 검사한다.
4. 가입에는 검증 응답의 `verifiedCustomer.di`와 `verifiedCustomer.phoneNumber`가 모두 필요하다. 누락되면 가입을 거부한다. 다날은 DI·성별·생년월일을 제공하지만 전화번호는 추가 계약과 신청이 필요할 수 있다. DI가 없는 경우도 중복 가입을 안전하게 보장할 수 없으므로 거부한다.
5. 검증된 생년월일은 서버 메모리에서 연령대로만 변환하고 원문은 보관하지 않는다. 성별 또는 생년월일이 없는 응답은 `UNKNOWN`으로 기록할 수 있지만, DI나 전화번호가 빠진 응답은 가입시킬 수 없다.

PortOne 공식 문서는 브라우저 SDK 응답에서 `identityVerificationId`를 받고, 고객사 서버가 REST API 단건 조회로 인증 완료 정보를 확인하도록 설명한다. 조회 결과의 `verifiedCustomer`에는 다날에서 이름·성별·생년월일·DI가 제공되지만, `phoneNumber`는 다날 계약 이후 별도 신청 절차를 거쳐야 제공된다. 따라서 현재 구현은 이 필드가 없으면 계정이나 세션을 발급하지 않으며, 실제 사용자 인증을 시도하기 전에 다날 추가정보 신청 완료 여부를 확인해야 한다. V2 브라우저 SDK는 npm `@portone/browser-sdk` 패키지에서 `@portone/browser-sdk/v2`를 import한다.

## 개인정보 처리

DI·전화번호를 로그, 브라우저 저장소 또는 일반 사용자 응답에 평문으로 남기지 않는다. 중앙 서버는 보호된 `MANUS_JWT_SECRET`에서 HKDF-SHA256과 서로 다른 목적 식별자를 사용해 DI HMAC, 전화번호 lookup HMAC, 전화번호 AES-256-GCM 키를 파생한다. 이 방식은 입력된 별도 암호화 키를 사용하지 않으며, 너무 짧은 키 입력은 사용하지 않는다. 서버 비밀이 없거나 파생에 실패하면 인증 완료를 거부한다. 프로젝트의 환경별 DB가 공유되므로 key derivation context는 환경별로 달라지지 않는다. 향후 서버 비밀 회전 시 기존 암호화 행을 보존할 수 있도록 key version/재암호화 절차를 함께 관리해야 한다.

전화번호 원문을 운영상 보존해야 하는 경우 AES-256-GCM으로 암호화해 중앙 DB에 저장하며, 조회에는 목적별 HMAC만 사용한다. 일반 API는 전화번호 전체를 반환하지 않는다. 일반 관리 화면에는 가운데 4자리를 마스킹하고 전체 번호 복호화는 최고 관리자 서버 권한과 접근 audit이 구성된 별도 경로에 한정한다. DI 원문과 생년월일 원문은 저장하지 않는다.

성별은 검증 결과에서 저장하고 연령대만 저장한다. 지역은 본인확인 공급자가 제공한다고 가정하지 않으며 사용자가 프로필에서 선택한다. 인증 challenge에는 만료·재사용 방지와 요청 origin 검증을 적용한다.

## 최초 프로필과 멤버십

신규 본인확인 사용자는 기존 프로필 설정 화면으로 이동한다. 닉네임과 사용자가 선택한 지역을 입력하고 성별·연령대는 검증된 값으로 표시한다. 추천인 코드는 선택 입력이며 `?ref=코드`는 미리 채우기만 한다. 저장 시 서버가 활성 partner-code registry를 검사하고 귀속을 사용자당 최초 1회만 허용한다. 등록된 코드는 수정할 수 없다. 예전 `NO. 1042` 등 브라우저 로컬 데모값은 서버에 등록된 활성 코드가 아닌 이상 유효한 추천으로 처리하지 않는다.

정회원 월 10,000원 자동갱신은 프로필에서 선택 동의한다. 미선택 사용자는 가입을 완료하고 홈으로 간다. 선택한 경우 동의 버전·시각·금액·주기를 서버에 기록하고 기존 Danal 호스티드 결제 흐름을 연다. 결제 취소·실패가 프로필 완료를 되돌리지 않는다. 이 본인확인 연동은 결제 승인이나 빌링키 발급을 직접 실행하지 않는다.

## 현재 설정 상태와 미완료 조건

프로젝트의 보호된 설정에는 PortOne Store ID, Danal 본인확인 Channel Key, 서버 전용 PortOne API Secret이 등록되어 있다. 해당 값은 소스·문서·로그에 복사하지 않는다. 공식 문서상 다날의 `phoneNumber` 반환은 별도 계약 신청이 필요할 수 있으므로 해당 계약이 확인되지 않은 동안 가입 완료는 fail-closed 한다. 실제 본인확인 요청은 아직 실행하지 않았으며, 사용자 본인확인 없이는 provider end-to-end 동작을 확인했다고 주장하지 않는다.

활성 추천인 코드가 현재 registry에 등록되어 있다는 근거는 없다. 서버는 등록부에 없는 코드를 모두 거부하며, 임의의 데모 코드를 자동으로 유효 처리하지 않는다.

## References

- [PortOne V2 JavaScript SDK reference](https://developers.portone.io/sdk/ko/v2-sdk/readme?v=v2)
- [PortOne V2 identity verification request](https://developers.portone.io/sdk/ko/v2-sdk/identity-verification-request?v=v2)
- [PortOne V2 identity verification response](https://developers.portone.io/sdk/ko/v2-sdk/identity-verification-response?v=v2)
- [PortOne identity verification integration](https://developers.portone.io/opi/ko/extra/identity-verification/readme-v2?v=v2)
- [PortOne Help Center: Danal identity-verification additional fields](https://help.portone.io/content/cellphone-identity-verification)
- [Danal identity verification](https://developers.portone.io/opi/ko/integration/pg/v2/danal-identity-verification?v=v2)
- [PortOne V2 identity verification REST API](https://developers.portone.io/api/rest-v2/identityVerification?v=v2)
