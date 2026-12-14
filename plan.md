# Staging 본인확인 경로 정비 계획

## 승인된 경계
사용자는 PortOne 본인확인 channel이 TEST이며 staging 전용임을 명시 확인했다. 이 계획은 `/home/staging/tkb-staging` source의 Consumer 및 staging common API에 한정한다. 운영 Consumer/Merchant, `tkb.ai.kr`, `biz.tkb.ai.kr`, API 3000/3101, production DB는 접근·변경하지 않는다. 이 승인에는 배포, PM2 재시작, browser 인증, phone/OTP, 결제, 쿠폰 발행/claim/redeem이 포함되지 않으며 이후 별도 승인이 필요하다.

## 구현 방식
- Consumer `PhoneOnboardingGate`에서 성인/학생 no-phone staging picker와 `enterStagingMode` client mutation 사용을 제거한다. Staging에서도 기존 `phoneIdentity.session` → `begin` → PortOne Browser SDK KCP TEST → `complete` 흐름만 사용한다. `VITE_PORTONE_STORE_ID` 또는 `VITE_PORTONE_IDENTITY_CHANNEL_KEY`가 비어 있으면 fail closed 하고 인증 요청을 보내지 않는다. 동의 표기를 PortOne 및 NHN KCP로 정합화한다.
- Common API에서 `enterStagingMode`를 `NODE_ENV=staging` 및 명시적 `TINKERBELL_STAGING_NO_PHONE_AUTH_ENABLED=1`일 때만 허용한다. 기본에는 opt-in이 없으므로 route는 404이며, 기존 `staging_test` identity는 opt-in 없이는 session을 authenticated로 만들지 않는다. Production은 항상 거부된다.
- API server variables `PORTONE_STORE_ID`, `PORTONE_IDENTITY_CHANNEL_KEY`, `PORTONE_API_SECRET`는 `config/api.env`에 둔다. PM2 staging API만 `config/api.env`를 추가 로드하고 Consumer/Merchant Vite process에는 전달하지 않는다. Client SDK에 필요한 공개 `VITE_PORTONE_*` 설정은 별도 public config에 둔다. `config/api.env`는 mode 0600, staging owner이며 `api.env` package exclusion을 보존한다.
- `server/consumer-onboarding/staging-auth-policy.ts`와 database-free unit test를 추가한다. `PhoneOnboardingGate` regression test는 staging picker 미존재, provider config fail-closed, KCP consent를 확인한다. Root API 및 Consumer typecheck/focused tests/build를 실행한다.

## 구조
`consumer/client/src/components/PhoneOnboardingGate.tsx`는 로그인 UI와 PortOne Browser SDK 호출을 소유하고, `consumer/client/src/components/PhoneOnboardingGate.test.ts`는 해당 화면의 회귀조건을 검사한다. `server/consumer-onboarding/router.ts`는 staging API의 identity/session procedure를 소유하고, 새 `staging-auth-policy.ts`는 no-phone synthetic auth의 default-deny 판단을 담당한다. `config/ecosystem.staging.cjs`/`.json`은 staging PM2 process별 env-file scope를 정한다. `config/api.env`는 API-only secret 입력 자리이며 실제 비밀값은 사용자가 PuTTY로 직접 입력한다.

## 제한과 rollback
Source/build checks 외에는 아무도 실행하지 않는다: 운영 API/DB 요청, migration, production write, 결제/청구, test bypass, browser/OTP 인증, coupon issuance/claim/redeem 금지. 배포 및 PM2 restart는 현재 승인에 포함되지 않는다. Source patch 전에 수정 대상 파일만 `/home/staging/.rollback/`의 권한 제한된 timestamped backup에 복사하고 checksum을 기록한다. 향후 별도 staging release/rollback 확인 및 승인을 받은 뒤에만 배포를 검토한다. DANGAM dashboard의 13개 버튼/구분선은 변경하지 않고 `Unverified`를 유지한다.


## Active-service isolation addendum
Consumer Vite watches active workspace source, so patch/build work is isolated to `/home/staging/.work/tkb-staging-auth-20261113`. Active `/home/staging/tkb-staging` source, PM2, public roots and services remain unchanged. Runtime env, DB data/runtime socket, logs, TLS keys and build outputs are excluded; dependencies are linked read-only.


## 2026-11-13 13:16 KST progress — isolated workcopy only

- Focused no-phone policy test 1/1 and Consumer onboarding tests 2/2 pass in the isolated workcopy. Root/common API and Consumer typecheck plus both builds pass.
- The Consumer JS bundle omits the no-phone picker text and includes the KCP consent label; the API build includes default-deny gating. A static copy omission was corrected only in the workcopy.
- Active source, PM2, public release, environment, and database remain unchanged. No browser login, OTP, payment, coupon issue/claim/PIN redeem, or production request occurred.
- Keep all live staging acceptance items unchecked until separate active-staging approval, API-only secret configuration, real browser authentication, authorized Merchant fixture, and end-to-end server-owned coupon/claim evidence.

## 2026-11-13 13:29 KST — 공개 배포 경로 재확인

사용자가 staging Consumer/API 적용과 재시작을 승인했으나, Nginx HTTPS vhost를 다시 확인해 public Consumer가 Vite 3011이 아니라 `/srv/tinkerbell-staging-public/current/consumer` static root에서 제공됨을 확인했다. Merchant도 `/current/merchant`를 static 제공하고, `/api/` 및 `/api/central/trpc`만 127.0.0.1:4001로 proxy한다. 현재 `current`는 `/srv/tinkerbell-staging-public/releases/20261113T024646Z`다.

따라서 3011 restart만으로 public Consumer 변경이 적용되지 않는다. 새 static release와 atomic `current` 전환은 별도 public staging deployment로 취급해 추가 승인을 기다린다. 새 release에는 기존 Merchant tree를 hash-identical로 보존한다. DB target은 `127.0.0.1:4306/tkb_staging`으로 재확인했다. Production API/DB, active source/config, PM2, static symlink는 아직 변경하지 않았고 DANGAM 상태는 `Unverified`다.

## 2026-11-13 13:51 KST — TEST credential values missing

사용자는 본인확인 채널이 TEST라고 확인했으나 실제 Store ID와 Identity Channel Key, PortOne API Secret 값은 채팅 또는 staging config에서 확인되지 않았다. 비밀값·식별값을 추정하지 않는다. `config/consumer-build.env`(Vite public identifiers)와 `config/api.env`(API Store/Channel 및 server-only API Secret)는 staging 전용 mode 0600 빈 템플릿으로 준비했다. 활성 서비스는 아직 reload/restart하지 않았고, static current symlink 및 Consumer/API release는 그대로다. 사용자가 PuTTY로 TEST 값을 설정하고 완료를 알려 준 뒤 값은 노출하지 않고 존재/형식만 확인한다.

## 2026-11-13 13:37–13:53 KST — approval received; credentials still missing

사용자는 Consumer public static release와 common API 4001만 적용하는 것을 승인했다. 실제 TEST Store ID, identity Channel Key, API Secret은 비어 있다. 빈 mode-0600 전용 템플릿만 존재한다. `current` symlink, active API build/PID, DB, Merchant static path는 변경하지 않았으며 release/build/restart/identity request는 credential 설정 후 진행한다. Production, DB writes/migrations, 결제·쿠폰 mutation은 범위 밖이다.

## 2026-11-13 13:56 KST — completion response; values still blank

사용자가 완료라고 답했지만 non-secret staging 검사에서 client와 API의 Store ID/Identity Channel Key 및 API Secret 5개가 모두 blank였다. Build/public release switch/API restart/identity request는 보류했다. API PID와 public `current` target은 변경되지 않았다. PuTTY에서 정확한 두 TEST env 파일에 값을 저장한 뒤에만 진행한다.

## 2026-11-13 14:14 KST — Store ID step

`config/consumer-build.env`의 `VITE_PORTONE_STORE_ID`는 non-empty이며 예상 형식과 일치함을 값 노출 없이 확인했다. 계정 유효성 또는 API 파일과의 일치는 아직 확인되지 않았다. Identity Channel Key와 API server values는 여전히 blank다. Build, release switch, API restart, identity request는 실행하지 않았다.

## 2026-11-13 14:50 KST — public identifiers present, API Secret not present

Consumer Store ID와 TEST identity Channel Key는 값 비출력 형식 검사에 통과했고 staging `config/api.env`에 동일 값으로 복사했다. API Secret은 비어 있고 `0600` server-only 설정 파일에 사용자가 직접 입력해야 한다. PM2, active API/public bundle, DB는 변경하지 않았으며 Secret 생성·재발급 또는 본인확인 호출 전이다.
