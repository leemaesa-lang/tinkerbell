# Staging 본인확인 보안 정비 TODO

## Outcome 1 — Consumer staging의 정상 본인확인 진입
- [ ] `stage.tkb.ai.kr`은 no-phone 성인/학생 staging picker나 synthetic identity 발급을 보여주거나 호출하지 않는다. Consumer staging은 `phoneIdentity.session` 및 실제 PortOne Browser SDK `begin`/`complete` 흐름만 사용한다.
- [ ] Client는 `VITE_PORTONE_STORE_ID` 및 `VITE_PORTONE_IDENTITY_CHANNEL_KEY`를 사용한다. 둘 중 하나라도 누락되면 인증 요청을 시작하지 않고 fail-closed 안내를 표시한다. 본인확인 동의의 제공자 표기는 PortOne 및 NHN KCP다.

## Outcome 2 — Server-side no-phone auth default deny
- [ ] `phoneIdentity.enterStagingMode`는 `NODE_ENV=staging` 및 명시적 `TINKERBELL_STAGING_NO_PHONE_AUTH_ENABLED=1`일 때만 허용한다. 기본 staging 및 production에서는 404로 거부한다.
- [ ] no-phone opt-in이 없으면 DB에 남아 있을 수 있는 `staging_test` identity도 `phoneIdentity.session`에서 authenticated로 취급하지 않는다. 정상 session은 PortOne server-side identity verification이 동일 ID, `VERIFIED`, store/channel을 통과한 뒤에만 발급된다.

## Outcome 3 — API secret 격리
- [ ] `PORTONE_STORE_ID`, `PORTONE_IDENTITY_CHANNEL_KEY`, `PORTONE_API_SECRET`은 staging API process 전용 `config/api.env`로 분리한다. 파일 mode는 0600, owner는 staging이며 채팅·로그·browser bundle·package에 실제 secret을 넣지 않는다.
- [ ] PM2의 `tkb-staging-api`만 API-only `config/api.env`를 추가로 읽는다. Consumer/Merchant Vite process는 이를 읽지 않는다. Client용 공개 `VITE_PORTONE_*` 설정은 별도로 둔다. `api.env`는 배포 package의 local-secret exclusion 대상이다.

## Outcome 4 — 코드 수준 검증 및 금지 경계
- [ ] Database-free auth policy test, Consumer onboarding regression test, root API 및 Consumer typecheck/build를 실행하고 결과를 기록한다.
- [ ] 이 승인으로 production 호출/수정, migration, staging deploy/PM2 restart, browser phone/OTP 인증, payment/charge, coupon issue/claim/PIN redeem은 하지 않는다. 각 실행은 이후 별도 승인과 준비 확인이 필요하다. KCP billing은 별도 KCP billing test channel/계약 확인 전 범위 밖이다.
- [ ] DANGAM dashboard의 13개 버튼과 구분선은 변경하지 않고 staging E2E가 같은 server-owned coupon/claim의 claim→PIN redeem 및 관리자 이력까지 증명할 때까지 `Unverified`를 유지한다.

- [ ] Keep patch and tests in isolated `/home/staging/.work/tkb-staging-auth-20261113`; do not modify active source/PM2 or deploy until separately approved.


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
