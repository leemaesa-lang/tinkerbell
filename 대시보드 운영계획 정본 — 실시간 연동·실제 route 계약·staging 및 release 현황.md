# 대시보드 운영계획 정본 — 실시간 연동·실제 route 계약·staging 및 release 현황

**기준일:** 2026-12-06 (KST)  
**문서 목적:** 소비자 앱(`tkb.ai.kr`), 사업자 앱(`biz.tkb.ai.kr`), 관리자 및 공유 API의 소스상 계약과 현재 확인 가능한 운영·staging 증거를 한 문서에서 구분하고, 운영 API와 대시보드의 안전한 실시간 연동 순서를 정한다.  
**중요 범위:** 이번 작성은 로컬 source와 이미 저장된 기록만 이용한 읽기 전용 문서화다. 운영/staging 서버·DB·웹 도메인에 접속하지 않았고, connector를 켜지 않았으며, 코드·Git·설정·배포를 변경하지 않았다.

## 1. 요약과 현재 결론

1. **현재 운영에 연결된 격리 staging이 이 sandbox에서 확인되지 않는다.** 2026-12-03 sandbox 관측 기록에는 `tkb-staging-mariadb.service`가 `not-found/inactive`, `127.0.0.1:4306` listener 없음, `/home/staging/tkb-staging` 경로 없음으로 남아 있다. 별도 과거 SSH 시도는 인증 거부였고, 2026-12-05 로컬-only 확인에서는 staging SSH alias의 `IdentityFile`과 연관 키 파일이 확인되지 않았다. 이는 **현재 sandbox에서 접속·검증할 staging이 연결되지 않았다는 뜻**이지, 외부에 staging 서버가 전혀 없다는 증명은 아니다.
2. **staging은 과거에 존재·작동했다고 기록돼 있다.** 기존 계획서에는 2026-11-13 staging API·Consumer·Merchant 서비스와 static release가 작동했던 기록이 있다. 이를 현재 운영 상태로 간주하면 안 된다.
3. **현재 production의 canonical source, 활성 API/정적 release, Nginx route map, live DB schema는 재검증되지 않았다.** 로컬 checkout은 `km-admin-dashboard-local` branch, `557e985` HEAD로 조사됐으나 작업 트리가 매우 dirty(당시 감사 집계: 176 tracked 변경, 223 untracked)하다. 이 checkout은 조사 대상 source일 뿐 production의 정본임이 입증되지 않았다.
4. **코드상 실제 route 계약은 확인되지만, production에 그 artifact가 올라가 있다는 증거는 아니다.** health 200, 정적 HTML, client route 이름만으로 cross-app 실데이터 연동이 입증되지 않는다.
5. **현재 별도 실시간 통합 대시보드가 Consumer·Merchant의 인증된 업무 데이터를 읽는다는 증거가 없다.** 기존 DANGAM 계획의 마지막 기록은 고정된 status/health 계열 public GET/BFF 중심이며, Consumer claim → Merchant redeem → Admin에서 같은 server-owned record를 확인하는 E2E 증거가 아니다.
6. **권고:** 먼저 staging 접속과 생산/비생산 분리를 새로 입증하고, Admin 내부 API에 read-only BFF를 좁게 추가·검증한 뒤 대시보드에서 30초 전후 polling으로 표시한다. 동일 테스트 레코드의 인증된 E2E를 통과하기 전에는 “실시간 운영 연동 완료”라고 표시하지 않는다.

## 2. 상태 표기 규칙

- **[소스 확인]** 현재 로컬 소스에서 client 호출, router 등록 또는 handler를 읽어 확인했다. production 배포 여부는 포함하지 않는다.
- **[과거 기록]** 날짜가 기재된 기존 계획서 또는 과거 관측이다. 현재 상태로 승격하지 않는다.
- **[사용자 제공·미검증]** 이전 대화에서 사용자가 제공한 release ID나 상태다. 이 sandbox에서 독립적으로 재확인하지 않았다.
- **[현재 미확인/차단]** 현재 환경에서 필요한 대상에 접속·검증하지 못했다.
- **[제안]** 아직 구현·승인·배포되지 않은 향후 설계다.

이 문서는 “현재 production 정본”을 재구성한 배포 인증서가 아니라, 현재 이용 가능한 증거를 보존한 **운영 기준선**이다.

## 3. staging 격리 및 접속 상태

### 3.1 현재 sandbox에서 관측된 차단 요인

| 관측 | 시점 | 결과 | 의미 |
|---|---|---|---|
| `tkb-staging-mariadb.service` 조회 | 2026-12-03 KST | `not-found/inactive` | 이 sandbox에 staging MariaDB service가 등록되어 있지 않음 |
| `127.0.0.1:4306` | 2026-12-03 KST | listener 없음 | 이 sandbox loopback에서 staging DB 포트가 열려 있지 않음 |
| `/home/staging/tkb-staging` | 2026-12-03 KST | 경로 없음 | 지정된 staging checkout/runtime 경로가 이 sandbox에 없음 |
| 과거 staging SSH 연결 | 이전 관측 | `Permission denied (publickey,password)` | 인증 성공 및 원격 격리 확인을 완료하지 못함 |
| SSH alias 및 키 존재 여부 | 2026-12-05 KST, local-only | `IdentityFile` 미지정, 연관 private/public key 파일 없음, fingerprint unavailable | 이 sandbox의 staging 접속 credential path가 준비·검증되지 않음 |
| Production 분리 확인 | 현재 작업 | 원격접속/DB접속 안 함 | staging 대 production 격리를 이번 작업에서 새로 입증하지 않음 |

**정확한 blocker:** staging 전용 SSH identity/host 신뢰 및 접속 가능한 staging service/database/runtime 경로가 현재 sandbox에 연결돼 있지 않다. 따라서 staging의 현재 schema, volume/datadir, 환경변수, service, port, active release를 검증할 수 없다. 승인된 범위에 따라 임의 SSH 우회, 서비스 시작, 파일 수정, DB 조회/쓰기 또는 production 접속은 하지 않았다.

### 3.2 과거 staging 기록—현재 증거와 분리

`/home/ubuntu/couponui/LIVE_INTEGRATION_EXECUTION_PLAN.md`의 마지막 staging 기록은 **2026-11-13 17:09–17:17 KST**다. 해당 문서에는 `20261113T0809Z-kcp-channel-fix` staging static release, staging API 4001 재시작, Consumer/Merchant/API health 200, 이전 release rollback 보존, Merchant asset subtree hash 유지 기록이 있다. 별도 2026-11-13 16:23–16:31 기록에는 `20261113T072100Z-auth-patch`와 `current` link가 기록되어 있다. 이 기록들도 provider 검증, 같은 쿠폰의 claim·redeem·Admin 확인을 입증하지 않으며 **2026-12-06 현재 staging의 존재나 연결 상태를 증명하지 않는다.**

과거 계획서의 2026-11-13 15:25–15:28 기록은 SSH host-key fingerprint 불일치로 접속을 중단한 내용도 포함한다. 호스트 키 검증을 낮추거나 우회하지 않았다는 기록이며, 현재 접속 허용 근거로 사용할 수 없다.

### 3.3 staging 재연결을 위한 선행 조건 [제안]

1. staging 전용 host/account와 신뢰된 host key fingerprint를 독립된 승인 경로로 확인한다.
2. staging alias의 IdentityFile이 staging 전용 파일을 가리키며, production key/host와 분리돼 있는지 local-only로 점검한다. 비밀 파일 원문은 열거나 출력하지 않는다.
3. read-only 접속 후 service, listener, DB/schema target, data directory/mount, 환경변수의 **키 존재/환경 분류**를 확인한다. 비밀값·회원 row는 확인하지 않는다.
4. staging DB host/port/schema, service 경로가 production `3306/tinkerbell_production`과 분리됐음을 다중 증거로 확인한다. 단순 이름 차이 또는 hostname만으로 격리 완료라 하지 않는다.
5. 격리 증거가 불완전하면 여기서 중단한다. service start, schema 생성, migration, seed, write query는 별도 명시적 staging 승인과 격리 확인 뒤에만 계획한다.

## 4. Source, release, artifact의 현재 근거

### 4.1 로컬 source 조사 상태

- **[소스 확인]** 조사 경로: `/home/ubuntu/tkb-admin-dashboard-local`.
- **[소스 확인]** Branch `km-admin-dashboard-local`, HEAD `557e985`.
- **[소스 확인]** 작업 트리는 매우 dirty로 집계됐으며 tracked/untracked 변경이 다수다. 이 디렉터리를 clean canonical checkout이나 production build 입력으로 취급하면 안 된다.
- **[소스 확인]** monorepo 안에 root/Admin, Consumer, Merchant client/API 관련 코드가 보인다. Consumer static build, Merchant static build, root/Admin/API build output 설정 및 release-switch 관련 일부 script/unit도 보이나, 이를 근거로 live Nginx root, systemd 상태 또는 운영 symlink를 단정할 수 없다.
- **[미확인]** canonical Git remote/branch, 배포 당시 commit과 현재 active asset의 대응, live source checksum, production Nginx vhost/proxy, service PID와 실제 환경변수, live schema는 이번 작업에서 재검증하지 않았다.

### 4.2 release provenance 기록

| 시점/출처 | 기록된 식별자 | 신뢰 범위 |
|---|---|---|
| 기존 계획서의 2026-11-11 기록 | API release `20261111T120750Z-consumer-community`, API artifact hash prefix `133acb5f…`, manifest source commit `4392229e…`; Consumer static manifest source commit `5c611758…`; Merchant asset hash prefix `502544748416…`(source commit 미기록); 별도 Admin API release `20261111T1504Z-admin-google-oauth-c9ef768`, artifact hash prefix `dd421766…` | **[과거 기록]** 그 날짜 기록일 뿐 현재 active release 아님 |
| 기존 계획서의 2026-11-13 staging 기록 | `20261113T072100Z-auth-patch`, 이후 `20261113T0809Z-kcp-channel-fix`; staging API port 4001 및 당시 static hash/manifest 증거 | **[과거 staging 기록]** 현재 staging/production 상태 아님 |
| 이전 대화에서 제공된 late-Nov production identifiers | API·Consumer `20261128T031057Z-consumer-community`; Admin static `20261127T172934Z-admin-static`; Merchant `merchant-current` target | **[사용자 제공·미검증]** 이번 sandbox에서 server symlink/active artifact를 조회하지 않음 |
| 2026-12-06 현재 production | active API/Consumer/Merchant/Admin release, bundle hash, rollback target | **[현재 미확인]** production 접속이나 공개 도메인 fetch를 수행하지 않아 확정 불가 |

기존 계획서의 release hash와 user-provided late-Nov release ID를 서로 이어 붙여 현재 release chain을 추정하지 않는다. `current` symlink, local `dist`, manifest의 존재만으로 public site가 해당 파일을 실제 serving한다고 결론 내리지 않는다. Production 배포 시에는 `active symlink → manifest → artifact checksum → public HTML → HTML이 참조하는 exact hashed JS/CSS → 브라우저가 로드한 asset`의 chain을 함께 검증해야 한다.

## 5. 앱 간 실제 source route 계약

**주의:** 아래는 source-level contract다. `https://tkb.ai.kr`, `https://biz.tkb.ai.kr`, `https://km.tkb.ai.kr`의 현재 Nginx/API target이 같은 source를 실행 중이라는 의미가 아니다. 같은 `/api/trpc` 문자열도 host별 reverse proxy target이 다를 수 있다.

### 5.1 Consumer: 본인확인·프로필·멤버십

| Source route | Method/path | 확인된 입력/인증·side effect | 결과/제약 |
|---|---|---|---|
| `phoneIdentity.begin` | tRPC mutation `POST /api/trpc/phoneIdentity.begin` | `{phoneNumberConsent:true}`. 로그인 전 호출 가능. HTTPS allowed origin 확인, provider config 및 DB 확인. challenge row 생성, challenge token을 Secure/HttpOnly/SameSite=None cookie로 결합 | `{storeId,channelKey,identityVerificationId,redirectUrl}`. 매 시작마다 새 challenge이며 별도 idempotency key 없음. 설정 문제는 `PRECONDITION_FAILED`, DB 불가 시 `SERVICE_UNAVAILABLE` |
| `phoneIdentity.complete` | tRPC mutation `POST /api/trpc/phoneIdentity.complete` | `{identityVerificationId}`(8–128 chars). challenge cookie+origin 일치, server-to-provider verification 후 트랜잭션. DI hash로 계정 연결/생성 | 인증된 session summary/cookie. Consumer identity에는 전화번호 hash+encrypted payload, 성별, `ageBand`, verification lease 등이 기록된다. raw birth date는 이 insert contract에 나오지 않는다. 재호출은 verified challenge의 completed user로 재인증하는 replay-safe 분기가 있으나 명시적 Idempotency-Key는 없음 |
| `phoneIdentity.session` | tRPC query `GET /api/trpc/phoneIdentity.session` | 입력 없음. signed session context와 Consumer audience 확인 | `{authenticated,profileComplete,identity:{gender,ageBand,verifiedAt}|null,profile:{nickname}|null,referralCode|null}` 형태의 요약. 인증되면 session cookie 재발급 가능 |
| `consumerProfile.get` | tRPC query `GET /api/trpc/consumerProfile.get` | Consumer phone-protected/origin 검사 | profile/referral summary. 개인정보 reveal endpoint로 해석하지 않음 |
| `consumerProfile.validateReferralCode` | tRPC query `GET /api/trpc/consumerProfile.validateReferralCode` | `{code}` 최대 32자, Consumer phone-protected | `{valid,partnerLabel}`. 조회 전용 |
| `consumerProfile.save` | tRPC mutation `POST /api/trpc/consumerProfile.save` | `{mode?,nickname,referralCode?}`; Consumer phone-protected. profile/referral attribution update | profile 저장. duplicate/invalid referral 및 선행조건은 conflict/bad request/precondition errors |
| `membership.getStatus` | tRPC query `GET /api/trpc/membership.getStatus` | 인증 Consumer identity 필요 | subscription/event grant/test entitlement을 합성한 membership status DTO를 조회. 결제 side effect 없음 |
| `membership.startCheckout` | tRPC mutation `POST /api/trpc/membership.startCheckout` | phone+profile protected; 자동갱신 동의와 복귀 origin 검증 | pending order/subscription 및 consent 기록, provider 시작 정보 반환. 이미 활성/불명확한 상태는 중복 시작 제한 |
| `membership.completeCheckout` | tRPC mutation `POST /api/trpc/membership.completeCheckout` | `{orderId,billingKey}`; signed Consumer session, server-side order/provider 검증 | payment result에 따라 membership 활성화. 불명확한 provider 결과는 UNKNOWN 상태로 blind retry 방지 |
| `membership.cancel` | tRPC mutation `POST /api/trpc/membership.cancel` | phone+profile protected | source 계약상 기간 말 cancel flag; 즉시 환불 또는 즉시 취소가 아님 |

**연령·PII 해석:** verified birth date로 정확한 age band와 membership exemption을 계산하고 Consumer identity row에 gender/ageBand를 기록하는 source path가 확인된다. raw birth date 저장/복호화/대시보드 반환은 해당 identity insert/summary만으로 입증되지 않는다. 대시보드는 우선 서버가 계산한 age band와 성별 등 최소 projection만 사용하고, 생년월일 원문 표시를 기본 업무 필드로 가정하면 안 된다.

### 5.2 Consumer: 쿠폰 발견·claim·wallet

| Source route | Method/path | 인증·side effect | 차이/제약 |
|---|---|---|---|
| 기존 discover | `GET /api/v1/consumer/coupons?regionCodes=…` | 선택 지역/category/usage/member filters. 현재 identity/age/membership 기반 eligibility 적용, read-only | legacy Consumer discovery 계약 |
| shared feed | `GET /api/v1/coupons?regionCodes=…` | feed 조회; optional subject. 조회는 claim 아님 | Consumer Home은 source 종류에 따라 shared/legacy feed를 함께 다룰 수 있음 |
| eligibility | `GET /api/v1/consumer/adult-eligibility` | optional/session user에 대해 adult/minor eligibility 조회 | client에서 실패 시 보수적으로 제한하는 동작이 기록됨 |
| shared claim | `POST /api/v1/coupons/{couponId}/claims` | 세션에서 서버가 subject 결정; 선택 방문/인원/지역 필드 및 `Idempotency-Key` 지원 | inventory decrement, claim/audit 기록, 월별 중복/eligibility/지역/member/stock 조건 확인. Claim은 redeem이 아님 |
| legacy claim | `POST /api/v1/consumer/coupons/{couponId}/claim` | Consumer session subject; `Idempotency-Key` 및 region input | legacy wallet DTO와 claim repository flow. shared endpoint와 입력·응답 model이 같다고 간주하지 말 것 |
| wallet | `GET /api/v1/me/coupons` | authenticated Consumer only; own wallet | coupon wallet/claim snapshots이며 **현금 잔액이 아님** |
| shared return | `POST /api/v1/me/coupons/{claimId}/return` | authenticated own claim | 반환 상태 전이; 구체 상태/허용 조건은 source DTO와 현재 API implementation에 따라야 함 |

추가 Consumer source REST에는 `/api/v1/consumer/me/favorites`, app notifications, campaign applications/messages, coupon reviews, events 등의 경로가 있다. 개발/preview 모드는 `/api/v1` 아래 mock router를 쓸 수 있고, mock response는 실제 DB·production contract 증거가 아니다. 두 claim path의 차이를 제거하거나 서로 alias라고 처리하기 전에 실제 mounted API와 consumer client가 어느 경로를 호출하는지 고정해야 한다.

### 5.3 Merchant: same-origin tRPC, 매장 권한, coupon lifecycle

**Transport:** Merchant client는 cookie credentials 포함 same-origin `POST/GET /api/trpc` tRPC transport를 사용한다. UI가 보내는 store ID는 권한의 근거가 아니다. server `protectedProcedure`, account membership 및 `requireStoreAccess` 계층이 account/store scope를 확인한다.

| Procedure family [소스 확인] | 역할 |
|---|---|
| `business.coupons.list` | 허가된 store scope의 coupon 조회 |
| `business.coupons.create` / draft 경로 | coupon draft 생성; idempotency/audit가 있는 source path |
| `business.coupons.updateDraft` | draft 편집 |
| `business.coupons.setStatus` | 유효한 상태 전이와 wallet hold/release 동작을 server에서 처리 |
| `business.coupons.pinStatus`, `business.coupons.setPin` | store redemption PIN 상태/변경; secret을 응답/로그/대시보드에 노출하지 않음 |
| `business.coupons.claimsForStore`, `redemptionHistory` | store 범위의 claim/redeem 관제 조회 |
| `business.coupons.reviewsForStore` | store 쿠폰 리뷰 조회 |
| `business.coupons.redeem` | 해당 store 권한, PIN, rate/idempotency, transactional validation 통과 후 redemption |
| `business.payments.startTopup`, `confirmTopup` | source에 handler가 있으나 selected-store wallet summary가 `sourceBalancesComplete:false`를 반환하는 일반 경로는 fail-closed gate됨. route 존재만으로 운영 충전 가능이라고 판단하지 않음 |
| `business.payments.startSubscription`, `confirmSubscription` | Merchant 구독 결제 route. Admin의 수동 subscription 상태 기록과 동일한 기능이 아님 |

쿠폰의 작성·발행·claim·사용은 별개 상태 전이다. Consumer claim만으로 redeem 처리하면 안 된다. Merchant redemption은 서버가 확인한 store scope와 PIN이 필요하다. 쿠폰 충전금/merchant wallet과 Consumer가 claim한 coupon wallet을 같은 잔액으로 보여주면 안 된다. 결제 route는 environment/PortOne mode 조건을 포함하므로 live payment 가능 여부는 production config/실제 provider 확인 없이 주장할 수 없다.

### 5.4 Merchant: 본인확인 route와 도메인 경계

- 현재 조사한 source tree에는 **`auth.phoneSignup.*` tRPC namespace가 확인되지 않았다.** 따라서 과거 대화에서 언급된 `auth.phoneSignup.config`를 지금 코드상 live route로 설명할 수 없다.
- 현재 Merchant UI의 `MerchantPhoneIdentityGate`는 `phoneIdentity.session`, `phoneIdentity.begin`, `phoneIdentity.complete`를 same-origin `/api/trpc`로 호출한다. staging용 별도 `phoneIdentity.enterStagingMerchantMode`도 UI에 있으나 host/flag gating이 있는 test-only route이며 production signup의 대체물이 아니다.
- shared server `assertPhoneIdentityOrigin`은 HTTPS origin, allowed phone identity origin, callback base URL 및 request host를 검사한다. `complete`는 origin-bound challenge cookie를 요구한다.
- server identity processing은 `merchant` audience와 Consumer audience를 분리한다. Merchant 분기는 `merchantPhoneIdentities`에 별도 identity row를 기록하며, Consumer identity의 gender/ageBand/profile을 Merchant 계정으로 합치지 않는다. 이 부분은 UI host gate + server audience/origin guard가 각각 책임진다.
- Client host gate는 `MERCHANT_PHONE_AUTH_HOST` 설정과 실제 hostname 일치를 요구한다. source 테스트에는 test host와 production host 불일치 시 false가 되는 경우가 있다. 실제 production build에서 define된 host 및 server proxy는 현재 미확인이다.

따라서 본 문서의 현재 route 정본은 `phoneIdentity.*`다. `auth.phoneSignup.*`를 Biz 전용 route로 따로 추가·복구·호출했다고 단정하지 않는다.

### 5.5 Admin: internal API 및 보호되는 업무 작업

- **[소스 확인]** Production internal Admin UI의 일반 내부 procedure는 `/api/internal-admin/trpc`를 사용하고, internal server의 allowlist·host/environment guard를 적용한다. `adminAuth.*` login/logout/me는 그 internal allowlist를 통과하는 일반 business operation과 구별된다.
- `adminEvents.dashboard`는 관제 조회용 read-only query다.
- `adminEvents.applyDraftBoost`는 PIN gate가 있는 draft boost mutation이다. 조회 대시보드와 변경 요청을 같은 read-only 권한으로 취급하지 않는다.
- `adminBusiness.operations.updateSubscription`은 기존 store subscription row의 기간/상태를 수정하는 Admin 내부 POST로, PIN·idempotency·audit event가 있다. 이것은 payment charge/청구 API가 아니다.
- legacy `grantCredit`/`recoverCredit` 경로는 fail-closed helper에 의해 거부된다. Event membership grant/revoke router는 staging router에만 있고 test cohort 제한이 기록돼 있다.
- production internal router에는 일반 coupon CRUD나 event campaign CRUD가 없다. coupon management router는 staging Admin에만 등록된 것으로 source audit됐다.
- Consumer/Business PII 목록은 기본 masking을 적용하며, 원문 reveal은 별도의 PIN/capability guard가 적용된다. UI 체크박스만으로 원문 접근권한이 생기지 않는다.

**Admin route 범위의 주의:** 위는 감사에서 확인된 procedure 이름·인가 형태다. 각 procedure의 상세 input schema/response field를 실제 dashboard BFF 설계 전에 해당 router의 TypeScript schema에서 다시 고정해야 한다. Local source에 경로가 있다는 사실만으로 production API가 현재 그 route를 제공한다고 주장하지 않는다.

## 6. 현재 운영 대시보드와 실시간 데이터 연결의 구분

기존 DANGAM 연동 계획에는 preview status BFF 및 고정 public page/health GET이 기록돼 있다. 이것은 다음을 입증하지 않는다.

- 운영 Admin 인증을 거쳐 Consumer/Merchant 업무 데이터를 조회한다.
- 동일한 database/schema와 subject/store scope를 공유한다.
- Consumer가 claim한 coupon record를 Merchant가 PIN으로 redeem하고, Admin이 같은 server-owned record의 상태를 확인한다.
- 화면에 보이는 data가 live API에서 왔고 mock/cache/static sample이 아니다.

대시보드가 “운영 데이터 접근 제한”, “이 배포 환경에서 운영 API를 호출하지 않음”과 같은 안내를 표시하는 경우, 이는 local/preview client가 real backend에 연결됐다는 뜻이 아니다. 해결은 UI 문구를 숨기는 것이 아니라 staging 또는 승인된 API/BFF 연결을 검증하고, 응답에 source·시간·release provenance를 표시하는 것이다.

## 7. 운영 API → 관리자 대시보드 실시간 연동 계획 [미구현 제안]

### 목표 범위

관리자가 Consumer·Merchant의 업무 상태를 **server-authorized read-only view**로 관제한다. 처음부터 전 영역 CRUD나 계정별 PII를 실시간 복제하지 않는다. 쿠폰 funnel의 최소 데이터부터 연동한다: 발행·게시 상태, claim 수, redemption 수, 재고/종료 상태, 지역/카테고리 요약, API freshness와 error count. Consumer/Merchant 개별 row는 필요한 화면에서 별도 capability를 확인한 뒤 최소 필드로 page한다.

### 단계 A — Contract freeze 및 데이터 소유권

1. canonical source commit과 clean isolated worktree를 확정하고, API·Consumer·Merchant·Admin build manifest 및 active release provenance를 수집한다.
2. 현재 사용 중인 API host/path, API process, Nginx proxy, database/schema를 읽기 전용으로 대조한다. `/api/health`는 service liveness만 의미하며 업무 route·schema·auth proof로 사용하지 않는다.
3. 각 field의 authoritative owner를 정한다. coupon lifecycle은 coupon service, claim은 Consumer claim repository/transaction, redeem은 Merchant store-scoped redeem transaction, event/member entitlement은 해당 Admin/Consumer service가 담당한다. Dashboard가 client가 보낸 `userId`, `accountId`, `storeId`로 범위를 선택하게 하지 않는다.
4. 개인 식별 정보는 dashboard aggregate에 포함하지 않는다. Age band/성별 등 target segmentation은 server-computed aggregate로 반환하고, raw birth date/phone/DI/credential/PIN은 default DTO에서 제외한다.

### 단계 B — Read-only Admin BFF부터

1. Admin UI에서 browser→DB direct access를 하지 않는다. Admin session/auth를 확인하는 internal API/BFF가 기존 domain service/repository의 조회 함수를 호출한다.
2. 기존 source route `adminEvents.dashboard`, `adminBusiness.summary`, `adminWorkspace.moduleStatus` 등은 **현재 코드에 있는 조회 기반**으로만 참고한다. 새로운 cross-app aggregate가 필요하면 별도 read-only procedure를 additive로 설계하고 기존 mutation route를 재사용해 조회처럼 포장하지 않는다.
3. 응답 DTO에는 최소 다음 메타데이터를 포함하도록 제안한다: `asOf`, `sourceRelease`, `freshnessSeconds`, `stale`, `data`. Aggregate는 pagination/cursor 및 필터 제한을 둔다. Secret, internal token, raw provider payload, challenge cookie, PIN, unrestricted PII는 제외한다.
4. Internal Admin allowlist 및 production/host guard에 새 query를 추가하고, role/capability를 서버에서 검증한다. User/merchant/store scope는 authenticated server context와 explicit permission에서 계산한다. Mutation namespace는 dashboard read role에 열지 않는다.
5. API outage 시 stale data를 새 자료처럼 보이지 않게 하고, `asOf` 및 오류 상태를 표기한다. UI의 disabled button은 서버 인가의 대체물이 아니다.

### 단계 C — Near-real-time refresh

- 초기 방식은 **30초 기본 polling**(±jitter)로 시작한다. Background tab은 polling을 정지하거나 낮춘다. timeout 후 exponential backoff, API `429/5xx` 처리, 요청 취소를 넣는다.
- Server cache는 5–15초 범위에서 workload 측정 후 결정하고, 민감한 per-user 응답은 공유 cache 금지/`private, no-store`를 사용한다. Cache key는 role/tenant/scope를 반드시 포함한다.
- UI는 `최근 갱신`, 데이터 범위, stale 상태를 표시한다. 업무 data freshness와 `/api/health`는 서로 다른 상태 지표다.
- 최초 release에는 SSE/WebSocket을 넣지 않는다. Polling 부하와 authorization이 입증된 뒤 필요한 event type만 좁게 publish하고 tenant-safe subscription 및 reconnect/backpressure를 설계한다.
- 제안 운영 기본값: 사용자당 dashboard polling 1회/30초, 동시 요청 제한, BFF 5–15초 cache, 90초 초과 data age이면 stale badge. 실제 수치는 load test 및 SLO 합의 뒤 확정한다.

### 단계 D — 테스트 및 증명

**단위/계약 테스트:** valid/invalid DTO, pagination limits, stale/cache behavior, malformed filters, provider/service unavailable.  
**인가 거부 테스트:** 미인증, expired/wrong-audience session, Consumer session으로 Admin 호출, read-only role의 mutation, Merchant A가 Store B 조회/수정, 클라이언트가 타인의 `userId/accountId/storeId`를 넣는 요청, internal endpoint allowlist 밖 procedure, 잘못된 host/origin은 모두 거부되어야 한다.  
**개인정보 테스트:** default masking 및 DTO schema상 raw phone/DOB/DI/PIN/secret 부재, permitted reveal은 capability/PIN/audit를 거친 경우만.  
**same-record E2E:** 격리 staging test identity로 Consumer가 coupon claim → 서버가 claim record 저장 → 동일 authorized store Merchant가 list/history에서 그 record 확인 → valid store PIN으로 redeem → Admin read-only view에서 같은 상태 전이 확인. 모든 단계의 record correlation은 비민감 test identifier로 하고, claim과 redeem을 별도 증거로 남긴다.  
**증거 요건:** source commit, test command/result, staging environment ID와 separation evidence, response metadata/record correlation, API/static release manifest/hash. Health 200이나 UI screenshot만으로 E2E PASS를 부여하지 않는다.

### 단계 E — production gate

Production 배포는 이번 문서 승인 범위가 아니다. 별도 명시 요청이 있을 때도 다음이 전부 충족돼야 한다: canonical clean source/reviewed commit, release artifacts 및 checksums 고정, staging E2E PASS, schema compatibility, backup 및 tested rollback, API/auth route checks, read-only/PII/security tests, documented change scope. API 변경은 필요 최소 route만 포함하며 Admin static, Merchant/Consumer checkout, PortOne/KCP config, DB migration은 각각 범위와 필요성이 독립적으로 검토되어야 한다. 실패 시 배포/전환을 중지하고 rollback한다.

## 8. 주요 보안·운영 통제

- **Tenant boundary:** merchant account membership과 store-level `requireStoreAccess`를 server에서 적용; Consumer identity와 Merchant identity는 audience/identity storage를 분리.
- **Admin separation:** internal Admin API allowlist·host guard·admin auth를 유지; public `/api/trpc`를 통한 privileged route 노출을 허용하지 않음.
- **Read/write separation:** dashboard의 read-only role은 mutation, redemption, refund, balance issue, entitlement grant에 접근하지 않음.
- **Idempotency/state:** claim/redeem/payment/credit flows를 서로 다른 business command로 유지하고, route별 idem/status guard를 우회하지 않음.
- **PII minimization:** 기본 masked view, 최소 field projection, 원문 reveal은 server capability/PIN/audit로 제한. 생년월일 원문은 대시보드 기본 출력 금지; 정확 연령이 필요하면 서버 계산 age/age band 사용.
- **Money semantics:** coupon wallet은 현금 잔액이 아니다. Admin 수동 subscription row 변경은 실제 결제가 아니다. Merchant topup handlers의 존재가 live top-up 승인을 의미하지 않는다.
- **Environment separation:** test identity/TEST provider 설정은 production에 전달하지 않음. 환경 값을 확인할 때는 키별 true/false/present 같은 최소 진단만 사용하고 값·URL·secret은 출력하지 않음.
- **Release provenance:** active symlink만 확인하지 말고 manifest/hash와 실제 public HTML·정확한 hashed asset, 필요하면 브라우저가 로드한 asset을 연결한다.

## 9. 미해결 질문 및 다음 실행 순서

### 현시점 blocker

1. 현재 sandbox에 staging 전용 SSH identity/host trust와 runtime/database target이 연결되어 있지 않다.
2. production active release 및 production API route가 이번 실행 환경에서 확인되지 않았다.
3. dirty local checkout을 canonical source 또는 release input으로 정할 수 없다.
4. cross-app same-record claim→redeem→Admin visibility의 현재 검증 증거가 없다.
5. existing DANGAM/status dashboard의 real API connectivity와 production data source가 이번 task에서 확인되지 않았다.

### 권고 순서

1. staging 연결을 별도 승인된 정보/도구로 복구하되, 먼저 read-only isolation proof를 얻는다.
2. `km-admin-dashboard-local`과 기존 DANGAM project의 역할을 분리해 canonical source/release branch와 dashboard deployment target을 정한다.
3. source-level API contract tests 및 tenant/PII denial tests를 clean isolated copy에서 실행한다.
4. staging read-only BFF endpoint 및 30초 polling dashboard를 구현·검증한다.
5. authorized staging Consumer/Merchant/Admin test identity로 same-record E2E를 수행한다.
6. 그 결과와 release provenance를 근거로 production deployment change request를 별도 작성한다. 현재는 운영 반영을 하지 않는다.

## 10. 조사 근거 파일

- Local source checkout: `/home/ubuntu/tkb-admin-dashboard-local` (dirty; production canonical source로 미확인)
- Existing historical plan: `/home/ubuntu/couponui/LIVE_INTEGRATION_EXECUTION_PLAN.md` (420 lines; latest dated staging notes 2026-11-13)
- Consumer/shared identity handler: `server/consumer-onboarding/router.ts`, `server/_core/core-app-router.ts`, `server/_core/public-api.ts`
- Consumer REST router/client: `consumer/server/consumer-api.ts`, `consumer/client/src/lib/consumer-api.ts`, `consumer/client/src/lib/dangam-coupons/shared/`
- Merchant identity/client: `merchant/client/src/components/MerchantPhoneIdentityGate.tsx`, `merchant/client/src/main.tsx`; Merchant server coupon/payments procedures under the local Merchant server source
- Admin internal routes/guards: `server/_core/km-admin-internal-api.ts`, `server/_core/km-admin-internal-router.ts`, `server/_core/km-admin-internal-boundary.ts`, plus Admin client routing
- Integration/security review method: `/home/ubuntu/skills/cross-app-api-integration/SKILL.md` and `references/contract-and-security-review.md`

---

**최종 주의:** 이 정본은 오늘 확보된 코드·기록 기반의 안전한 현황표이지, production 운영 release 확인서가 아니다. staging 연결과 production artifact mapping을 다시 입증하기 전까지는 “현재 실시간 연동됨”, “현재 release가 X임”, “운영 E2E 완료”라고 표시하지 않는다.
