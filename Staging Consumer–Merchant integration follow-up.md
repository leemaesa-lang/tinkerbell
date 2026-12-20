# Staging Consumer–Merchant integration follow-up

## Previously delivered outcomes to preserve
- [x] Staging claim issuance stores the merchant business-registration HMAC snapshot; approved membership-exemption fields were applied in the staging schema migration recorded as 0013.
- [x] Staging API 4001 was deployed for the integration source and its health endpoint returned HTTP 200.
- [x] Merchant static release `20261114T035355Z-merchant-pin-d1235a5` includes the four-character alphanumeric PIN policy and fails closed before coupon publication/reactivation if a valid PIN is absent; its public assets matched the intended build.
- [x] The store PIN contract is exactly four ASCII alphanumeric characters (`A–Z`, `a–z`, `0–9`), normalized and compared case-insensitively. Numeric-only compatibility remains limited to legacy records.
- [ ] Authenticated same-record staging E2E—Consumer claim followed by Merchant PIN redemption—remains unverified; do not report it as complete without evidence.

## Current request outcomes

### Outcome 1 — Merchant membership information
- [ ] Remove redundant standalone guidance boxes from the staging membership screen.
- [ ] Place exactly `정기 구독 회원은 월 50장 당일 할인 쿠폰 무료 제공` inside the regular-member card.
- [ ] Preserve material payment/subscription disclosures. Keep the existing monthly subscription free-coupon API limit unchanged.

### Outcome 2 — Merchant PIN generation and redemption input
- [ ] Provide a secure generate action that produces exactly four ASCII letters/digits from `A–Z`, `a–z`, and `0–9`, including possible mixed-case strings; no symbols or non-ASCII characters.
- [ ] Manual PIN entry accepts the same alphabet. Preserve mixed-case draft input and rely on server normalization/case-insensitive comparison.
- [ ] Never retrieve or reveal a previously saved PIN. Merchant redemption still requires the current store PIN and server-side store ownership check.

### Outcome 3 — internal claim IDs and Consumer use readiness
- [ ] Do not create a separate eight-character coupon code. Claim UUIDs stay internal; neither Consumer nor Merchant screens display a UUID or other alphanumeric claim identifier.
- [ ] On Consumer `사용하기`, automatically send the server-owned claim UUID to the authenticated backend. Verify that the claim belongs to the signed-in Consumer and is active; return only a generic readiness result without echoing the identifier.
- [ ] This Consumer action must not request a PIN, mark a coupon used, deduct inventory, or show a successful-redemption state. Direct Consumer redemption must fail closed.
- [ ] Merchant selection retains the UUID only as a hidden value/API input and displays coupon title/date only. Keep the same claim record for Merchant redemption.

### Outcome 4 — Merchant-only redemption and staging release
- [ ] Only the Merchant path may complete redemption, after server-side store ownership and the four-character alphanumeric PIN are validated; preserve existing idempotency and audit behavior.
- [ ] Add focused API/UI regression tests and rerun Consumer/Merchant type checks, suites, and static builds from an isolated source copy.
- [x] Apply only the verified staging static changes and staging API route change, if needed, using existing rollback protection; keep the subscription quota and DB schema unchanged. Static-only release `20261114T072120Z-coupon-readiness-merchant-pin` is active, with `20261114T035355Z-merchant-pin-d1235a5` retained as immediate rollback; API route was already present, quota/schema were unchanged.
- [ ] Verify staging health, public HTML and exact hashed JS assets, requested copy, hidden identifiers, and rendered screens where a normal phone-authenticated session is available. Do not change phone authentication or use fabricated accounts/claims for tests.

## Current status
- Staging static assets are now updated and public asset/API checks passed; no staging API restart or DB/schema/quota change was made. The source worktree remains uncommitted.
- No coupon, claim, user, or PIN records have been created or changed. Authenticated same-record E2E remains open.
- The staging browser loaded the new Merchant bundle but currently shows a “Manus로 로그인” gate. No login was submitted or bypassed because the required business flow is phone-authenticated/automatic login.

## 2026-11-14 final validation and cleanup — E2E still blocked
- Pre-fix baseline: focused Consumer readiness API/UI suites passed 17/17; a full Consumer run reported 11 failed files / 102 passed and 14 failed / 585 passed tests. Full Merchant suite passed 10 files / 53 tests. Both Vite static builds succeeded. A later `pnpm check` in this disposable copy reported missing `cookie` types and `sdk.ts` errors, so not every typecheck is green.
- Active Consumer asset is `/assets/index-C79TMecQ.js` (SHA-256 `9d46389ef43639a42086d1d3e9e10d13b1375f8ea2f79880b4f591a084bb50c9`) and Merchant asset is `/assets/index-BgtOS458.js` (SHA-256 `339b0898e837366aaf57657831f2a5bacf2e2f6349383c0b9c929dc9938e7f3f`). HTML/assets returned 200; the readiness route returned 401 anonymously; health returned 200. Exact copy, hidden UUID-fragment marker, and Web Crypto generator markers were verified in the public assets.
- The corrected staging host fingerprint was verified and the staging account/key succeeded. The right-side browser loaded the new Merchant bundle but showed “Manus로 로그인”; no login was submitted. Same-record claim→PIN redemption remains unverified, with no fabricated records and no data changes.
- Cleanup completed at 2026-11-14 15:47 KST: removed only `/tmp/tkb-stage-full.tdsdmh` and its run-created locator `/tmp/tkb-stage-full.dir`; all pre-existing temporary directories were left untouched.

- Final cleanup at 2026-11-14 16:29 KST: removed only this run's `/tmp/tkb-stage-consumer-complete.isrAwr`, local artifact workspace `/tmp/tkb-stage-release-20261114T072120Z.h6wrss`, locators, temporary SSH verification directories and focused test logs. The active staging release remains for service/rollback; pre-existing `/tmp/tkb-*` artifacts remain untouched.


## Consumer regression follow-up — 2026-11-14 18:27 KST
- [x] Updated stale Consumer assertions to match the current reservation request contract, shared membership helper/repository mode, local distance sorting, partner referral copy, wallet status projection, and Home coupon text selectors. The approved PIN/readiness/subscription policy was not changed.
- [x] Applied the requested UI CSS: meeting-sort tabs are 36px high with 14px labels; marketplace detail status and popover options are 13px; marketplace listing metadata is 12px; transaction-chat preview/time/status are 13px/12px/11px.
- [x] Non-auth Consumer Vitest run: 107 test files passed, 583 tests passed. The six phone-auth, identity-verification, session and guest-browse files were intentionally excluded because additional authentication/login testing is on hold: `PhoneOnboardingGate.test.ts`, `session-identity.test.ts`, `consumer-guest-browse.test.ts`, `session-bridge.test.ts`, `auth.logout.test.ts`, and `identity-verification.test.ts`.
- [x] Consumer static build succeeded and `git diff --check` passed. Vite emitted only its existing large-chunk advisory (JS bundle about 1.82 MB before gzip).
- The Consumer-only follow-up was committed as `a6e8972` and did not touch staging at that checkpoint. The later Merchant phone-auth deployment is recorded below; the pre-existing untracked `consumer/drizzle/0012_marketplace-chat.sql` remains untouched.


## Merchant phone authentication (staging-only; deployed and preview-verified 2026-11-14)
- [x] Added a Merchant phone-auth gate that activates only on the exact Business hostname injected into the staging build; production hosts and separate Manus credentials are not accepted. The business workspace stays hidden until the shared phone-identity session is authenticated.
- [x] Reused the server-owned `phoneIdentity.begin` challenge, PortOne Browser SDK, server-side `phoneIdentity.complete` verification, callback-ID validation/cleanup, and existing server-issued session cookie. Account/store authorization remains server-owned; the client does not submit account/store/user IDs as proof of ownership.
- [x] Staging API policy permits the Business audience only with `NODE_ENV=staging` and the existing `TINKERBELL_STAGING_PORTONE_TEST_IDENTITY_ENABLED=1` opt-in; Consumer behavior is preserved; Admin/non-staging audiences remain denied. No-phone staging authentication is disabled in the policy.
- [x] Validation passed: Merchant Vitest **6 files / 29 tests**, live-source staging audience policy **2/2 tests**, identity-link policy **5/5 tests**, Merchant staging static build, remote API bundle build, and `git diff --check`. Full repository `tsc` remains open below.
- [x] Updated only the two staging API policy source files after backing them up, then built the API candidate from the live staging source tree (not a wholesale local bundle). Restarted only `tkb-staging-api`; PM2 is `online`, `/api/health` returned HTTP 200, and the active bundle SHA-256 is `693a79b97adc4ff857838d10b7b48f695777d154eb93bfd47102062fd17d915c` (previous `affa8857b8cb817f5865a75fa31469dd7054acbd00b204c6263e616cc4840719`).
- [x] Committed the Merchant phone-auth source as `e50d17eefa62f88bff07ec45367f05be5f96533c` (`feat(staging): Merchant phone identity gate`) on the local `staging-policy-work` branch. No GitHub push was performed.
- [x] Activated commit-linked metadata release `20261114T1027Z-merchant-phone-auth-e50d17e`; its immediate rollback target is `20261114T1010Z-merchant-phone-auth`. This metadata-only release reused the exact verified Merchant/API artifacts. Stage-biz HTML and JS returned HTTP 200; Merchant JS `/assets/index-B5UwgvXG.js` SHA-256 `38893e1e64b0bc5a7a0c6835ecd306d33fcfea9614e570068a1b753a9a530cbf`; the Consumer JS stayed byte-identical at `9d46389ef43639a42086d1d3e9e10d13b1375f8ea2f79880b4f591a084bb50c9`. Nginx configuration was not changed or reloaded, and the API was not restarted for this metadata-only release.
- [x] Cache-busted right-side browser verification after the commit-linked release showed the phone-auth consent screen and actually loaded `/assets/index-B5UwgvXG.js`; the exact screen copy was visible. No login button or consent checkbox was activated.
- [ ] Full `tsc --noEmit -p merchant/tsconfig.json` is not green: 32 errors are reported in three unrelated `server/mock` files because `@shared/bridge-contracts` does not resolve in this workspace and mock item types cascade. No edited Merchant client/auth file was reported; the Vite static build succeeds.
- [ ] Real staging phone verification/OTP, actual existing-account resolution, and the post-auth Merchant workspace remain unverified. No phone number/OTP was entered and no DB row or session was created; no migration/schema change occurred. Do not auto-link an unlinked legacy business account from a client-supplied phone number alone.


## Merchant phone-auth redirect follow-up (2026-11-14)
- [x] Kept the supported PortOne V2 `forceRedirect: true` option and added explicit `windowType: { pc: "REDIRECTION", mobile: "REDIRECTION" }` together with the server-issued same-origin `redirectUrl`. The SDK contract supports all three; the previous statement that `forceRedirect` was unsupported was incorrect.
- [x] Added a regression test for desktop/mobile redirect mode. Merchant tests pass **6 files / 30 tests**; staging-mode Merchant static build succeeds.
- [x] Committed the redirect fix as `eadccad8392f032dde5c89cff2884c4dacbc25fb` (`fix(staging): use redirect window for Merchant phone identity`).
- [x] Activated staging static release `20261114T1051Z-merchant-phone-redirect`, rollback target `20261114T1027Z-merchant-phone-auth-e50d17e`. Public stage-biz root/JS/CSS returned HTTP 200; served JS `/assets/index-C428vi6x.js` SHA-256 `4ca8c00123b0f3e261e58dee1af77987fd3cec67c1f0bfd80eea26f709d47e34`. Consumer asset and staging API bundle remained unchanged; no API restart, database write, or Nginx reload.
- [x] Refreshed the right-side staging browser with a cache-busting URL. It rendered the phone-auth form and loaded the new JS/CSS. The required consent is unchecked and the start button remains disabled; no form control was activated.
- [ ] User-driven staging verification still required: check the consent box, press **휴대폰 본인인증 시작**, and complete the provider flow in the staging browser. Keep phone number/OTP out of chat. Until the browser returns with an authenticated session and the existing business account is visible, successful identity/login and workspace access are not confirmed.



## Coupon real-time monitoring request — staging only
### Outcome 5 — Admin navigation and monitoring feed
- [x] Add the left-menu page named exactly `가맹점 쿠폰 실시간 관제` and a dedicated route.
- [x] Show merchant coupon publication, consumer Claim, and merchant PIN Redeem events separately; Claim must never be presented as Redeem.
- [x] Track adult (19+) provider identity-verification completions associated with coupon activity, exclude under-19 and staging-test identities from adult counts, and refresh recent events automatically.
### Outcome 6 — Region and merchant details with PII policy
- [x] Provide cascading region filters for 시·도 / 시·군·구 / 읍·면·동 and apply them server-side to the monitoring feed and merchant list.
- [x] Display merchant owner age band, gender, and mobile contact in the monitor's table/detail view when the source identity/contact exists.
- [x] Only super-admin identities in `TINKERBELL_SUPER_ADMIN_OPEN_IDS` may retrieve a full phone number via an explicit audited reveal; all other admins receive masked contact data. Do not return full phone numbers in the normal list DTO or logs.
### Outcome 7 — Isolation and activation limits
- [x] Keep all changes and verification limited to the explicitly configured staging Admin host and dedicated staging database with an active staging runtime marker. Unknown/missing staging host, database target, or marker must fail closed.
- [x] Do not contact, modify, test against, or deploy to production. Do not run API/DB services or migrations until staging-only runtime configuration and target are verified.
- [x] Verify implementation with database-free focused tests and a static build; do not claim live staging integration or screen verification until a staging Admin host/runtime and authenticated admin session are available.
### Outcome 8 — Live staging activation
- [ ] After staging-only Admin/API source, host, and runtime configuration are verified, build/release only to that staging target and verify the page and authenticated monitoring API there. Do not deploy to or test against production.
### Implementation status — Admin coupon monitor (2026-11-14 21:06 KST)

- UI source is implemented: staging-only sidebar entry and client route, separate publication/Claim/Redeem/adult-verification events, Seoul-day counters refreshed every 10 seconds, cascading 시·도 / 시·군·구 / 읍·면·동 filters, owner age band/gender/contact in both table and detail dialog, and a 60-second full-phone reveal expiry with state cleared on region/tab changes.
- API source is mounted at `adminBusiness.monitoring` in the shared Admin router used by the non-development core app. Procedures require admin role, `NODE_ENV=staging`, the exact configured Admin audience host, an active staging runtime marker, and `DATABASE_URL` exactly targeting `127.0.0.1:4306/tkb_staging`. Adult verification projections accept only provider identities in age bands 19+; general Admin list results contain masked contacts; allowlisted super-admin reveals are explicit and audited without logging the number.
- Local validation: focused policy/build-gate/request-boundary suites passed **16/16**; `pnpm check --pretty false` passed; `pnpm build` passed. A separate static build with a dummy staging host/secret verified the staging monitor label and host marker are compiled only under the explicit staging build gate and that the dummy secret is absent from output. `git diff --check` passed. Vite reported its existing non-fatal large-chunk and runtime config-script advisories.
- Live staging activation and browser/API integration remain **open**: this workspace's `README-STAGING-ONLY.txt` says staging DB/API runtime configuration is not installed and services must not start until the staging-only source/config are verified. No DB/API service, migration, external deployment, or production resource was touched. Use the staging release job's explicit `TINKERBELL_STAGING_ADMIN_BUILD=1` marker together with the verified staging target when that preflight is available.

- Clarification: the under-19 exclusion applies to adult-verification activity/counts only. If a business owner has a provider-verified identity, the merchant detail projection can show the owner age band (including `UNDER_14` / `14_18`) and gender requested by the user; synthetic `staging_test` identity data is still excluded.

- Local UI preview follow-up: the separate `TINKERBELL_LOCAL_MONITORING_PREVIEW=1` build uses synthetic fixtures only, activates only on the sandbox preview hostname, and disables all monitoring tRPC queries. The preview was opened in the right-side browser; the activity/merchant tabs, detail modal, Seoul cascading region filter, and local masked-to-sample-phone reveal were exercised. Browser resource inspection returned no `/api/trpc` or `/api/health` requests. This verifies UI interactions only, not live staging API integration or real authorization enforcement.


## Admin sidebar 12-module live-data request — 2026-11-14

### Outcome A — Exact navigation routes
- [ ] Make all of these left-menu entries clickable and route each to its own page component: `가맹점 쿠폰 실시간 관제`, `가맹점 예치금/PG 환불`, `실시간 거래 원장`, `출금/환불 승인 센터`, `세무/정산 관리`, `지역별 수익 분석`, `가맹점 입점 심사`, `영업 파트너/수당 관리`, `로컬 영업사원 관리`, `소비자 회원 관리`, `가맹점 쿠폰/프로모션 관리`, `체험단 연령 컴플라이언스`.

### Outcome B — Dynamic data and filters
- [ ] Replace sample/static-only displays with the authoritative server-owned backend data for each module; provide detailed records and province/district/eup-myeon-dong filters where the actual data has canonical region fields.
- [ ] Show merchant owner age band, gender, and mobile contact only where an authoritative verified relationship exists. Mask phone numbers for general admins; require an allowlisted, explicit, audited reveal for a super-admin. Never infer merchant demographics from consumer identities.
- [ ] Do not present Preview Mock data or status-only payment markers as actual financial transactions, refunds, tax settlement, or bank transfers.

### Outcome C — Build and interactive verification
- [ ] After the exact staging API/source, host, database target, authorization, and per-module data contracts are verified, build the server and client, click each requested route, and verify real staging behavior using an authorized staging session. Do not seed/enter data or execute financial/identity mutations before their exact staging scope and workflow are verified. Production remains prohibited.

### Source audit/access status
- [ ] See `ADMIN-DASHBOARD-12-MODULE-AUDIT.md` for the code-backed, per-module audit. The coupon-monitoring page has a staging-gated DB-backed API source in this checkout; most neighboring views are volatile Preview Mock data and several requested modules lack a dedicated page/API or authoritative contract.
- [x] Initial SSH attempts were rejected; after the user registered the existing public key for `staging`, the read-only metadata inspection succeeded (see Outcome 125). No external API/DB call, service start/restart, migration, data write, commit, or deploy occurred. `README-STAGING-ONLY.txt` prohibits starting services before staging-only source/config verification.


### Read-only staging preflight update — 2026-11-14 22:23 KST
- [x] The user registered the existing source public key for `staging`; SSH succeeded and the server fingerprint matched the user's out-of-band confirmation. Read-only process/listener inspection found loopback ports 4001, 3011, 3017 and MariaDB 127.0.0.1:4306. Sanitized `staging.env` identifies `NODE_ENV=staging`, dedicated schema `tkb_staging`, target `mysql://127.0.0.1:4306/tkb_staging`, auth marker `1`, and Admin host `admin.staging.invalid`.
- [ ] Stop before any staging/production build, release, or runtime action: the staging README says the app/process config is not installed although code, PM2 config, and listeners exist; `/home/staging/tkb-staging/current-release` points outside the staging root to `/srv/tinkerbell/releases/20261108T194452Z-commercial-test-campaign-97`; and no `.git` revision exists under the staging root. The target was not followed or read. The placeholder Admin host is not a browser-verifiable staging origin. Resolve the isolated release root, canonical revision, and real staging Admin hostname first. A local static UI Preview build is separate and does not alter this blocker.
- No API/health HTTP request, database query, source read outside `/home/staging/tkb-staging`, service start/restart, migration, record write, release switch, or production access occurred.


## Local Admin workspace Preview — 2026-11-14
- [x] In the right-side sandbox Preview only, show all 12 exact requested Admin menu labels and make every entry route to an interactive page surface; retain the existing synthetic coupon-monitoring page.
- [x] For the other 11 pages, present editable per-page requirement notes and a clear disconnected/empty state. Keep notes in this browser tab only; do not call APIs, DBs, or production/staging services and do not present fabricated records as real data.
- [x] Keep these preview-only routes/menu items unavailable outside the explicitly compiled sandbox Preview host; preserve the existing staging and production route gates.


### Local Preview evidence
- Build/typecheck: `pnpm check --pretty false` passed; `pnpm build:static` passed with dummy local-only build values, and the dummy secret was absent from the emitted assets. The route manifest includes all 12 exact labels; root and nested Preview paths returned HTTP 200.
- Browser: all 12 sidebar links were clicked and each displayed its matching title. The deposit/refund page accepted a sample requirement note and rendered it from tab-local `sessionStorage`; the test note was then removed. Resource timing showed zero `/api/trpc` and `/api/health` requests.
- The right-side Preview is left on the coupon-monitoring page with general-admin masking and the LOCAL PREVIEW label. Its coupon rows are synthetic fixtures; the other 11 pages intentionally show an empty disconnected state. No real API/DB or production data was accessed.


## 2026-11-15 — 관제 지역 계층 및 실제 활동표 데이터 바인딩
- [x] 지역 셀렉트는 기존 가맹점의 등록 지역과 공식 행정동 원본을 합쳐 전국 시·도 / 시·군·구 / 읍·면·동을 제공한다. `경기도 → 군포시 → 산본1동·산본2동`을 포함하고, 실제 저장 데이터에 `산본동` 표기가 있으면 그 값도 누락하지 않는다. 완료: 지역 테스트에서 전국 시·도 및 군포·산본 계층과 실제 관측 별칭 보존을 확인했다.
- [x] 실제 staging Admin의 활동표에 서버 소유 Claim/Redeem/쿠폰 발행/성인 인증 활동과 해당 가맹점의 상호·지역·대표자 검증 연령대·성별·연락처를 함께 바인딩한다. Claim과 Redeem은 각각의 별도 상태로 표시한다. 완료: authenticated staging tRPC activity query, server-side owner join, UI 필드 바인딩을 빌드로 확인했다. 실제 레코드 출력은 유효한 staging Admin origin 확인 전까지 미검증이다.
- [x] 가맹점 연락처는 활동/목록 응답에서 계속 마스킹한다. 허용목록 최고관리자의 원문 조회만 기존 서버 권한 검사와 감사 기록을 거친다. 소비자 식별자, 쿠폰 내부 UUID, 암호문·원문 전화번호는 일반 활동 응답에 포함하지 않는다. 완료: activity DTO는 store join key/contact-availability 플래그를 제거하며, 원문 전화번호는 허용목록/감사 경로에만 둔다.
- [x] 모든 실제 조회는 기존 staging Admin 인증·호스트·전용 DB·runtime marker 가드를 유지한다. local UI Preview는 합성 데이터 표시를 유지하고 live staging API/DB를 호출하지 않으며, production과 DB schema/migration은 건드리지 않는다. 완료: live API/DB/production 접속·쓰기·배포 없이 코드와 빌드만 확인했다.
- [x] 코드/DB-free 테스트와 staging Admin client/server build를 실행해 결과를 기록한다. 완료: `pnpm check`, 대상 테스트 8/8, `pnpm build`, `git diff --check` 통과.
- [ ] 실제 브라우저 데이터 검증은 정확한 staging Admin hostname/runtime과 승인된 관리자 세션이 확인될 때만 수행한다. 현재 설정의 `admin.staging.invalid`는 placeholder이고 읽기 전용 점검에서 일치하는 Admin vhost를 찾지 못해, 실제 가맹점 레코드는 조회하지 않았다.

### Verification evidence
- 전체 `pnpm test`: 583개 중 578개 통과, 5개 실패. `server/auth.logout.test.ts` / `server/_core/core-app-router.test.ts`는 refined Zod schema에 `.extend()`를 적용하는 오류로 수집 실패; 나머지 4개는 기존 Admin Preview 기대 문자열 불일치(`ManusAdminGate.test.ts`, `admin-preview-health.test.ts`)이다. 모니터링 변경 관련 focused test 8개는 모두 통과했다.
- `pnpm build`는 성공했다. Vite의 non-module `/api/platform/config.js` 경고와 500kB 초과 chunk 경고는 있었으나 산출물 생성을 막지 않았다. staging 서비스 시작, API/DB 호출, release 전환, production 변경은 하지 않았다.


## 실시간 거래 원장 — staging only (2026-11-15)

### Outcome D — 실제 거래 원장 API와 화면
- [ ] 플랫폼 내에서 발생하는 모든 현금, 쿠폰 발행/사용(Claim·Redeem), PG 결제, 예치금 충전 및 차감 내역이 원장(Ledger) 형태로 실시간 기록·조회되도록 구현.
- [ ] 상단에 검색 바 및 필터(거래 유형별: 충전/사용/환불/수수료, 지역별: 시·도 / 시·군·구 / 읍·면·동) 추가.
- [ ] 원장 테이블에는 거래 일시, 거래 유형 (충전, 쿠폰 사용, 환불, 수수료 차감 등), 가맹점 정보 (지역, 상호명, 대표자 정보), 거래 금액 및 거래 전·후 잔액 (Balance), 관련 주문번호 또는 쿠폰 ID를 표시.
- [ ] 당근마켓 스타일의 DANGAM 다크모드를 유지하고 글자 크기는 14px 이상으로 가독성을 확보.
- [ ] 샘플 데이터가 아닌 실제 DB 및 API와 바인딩하여 정상 작동하도록 구현하고 빌드 확인.
- [ ] 이 작업과 확인은 staging 환경에만 한정하고 production DB/API 및 배포는 건드리지 않는다.

### Read-only source audit — implementation constraints
- [x] 실제 코드에 있는 영속 출처는 `business_wallet_balances`, `business_payment_transactions`(현재 충전 기록 쓰기 경로), `business_coupon_wallet_ledger`(쿠폰 hold/settlement/release), `business_coupon_claims`, `business_coupon_redemptions`, 쿠폰 발행 시각(`coupons.liveAt`)이다. 대표자 연령/성별/연락처는 기존 관리자 projection을 재사용하고 연락처는 항상 마스킹한다.
- [x] `business_payment_transactions.transactionType`에는 `refund` 값이 선언되어 있지만 저장소에는 환불 transaction writer가 없고, `business_trial_visit_charges`도 스키마 외에 writer가 검색되지 않았다. 파트너 정산 테이블 역시 실제 writer가 확인되지 않았다. 이 항목들을 mock 또는 추정값으로 채우지 않는다.
- [x] 저장소에는 계정 관리자용 실제 잔액/충전 query가 있으나 통합 관리자 원장 read endpoint는 없다. 로컬 환불 페이지는 `ops.adminRefunds` mock query이며 실제 PG 환불 API가 아니다.
- [ ] 실제 staging DB/API 연결, 스키마 적용 및 실제 레코드 유무는 확인 전이다. 현재 source checkout의 `README-STAGING-ONLY.txt` 및 `TODO.md`에 따르면 Admin staging hostname은 `admin.staging.invalid` placeholder이며, 외부 API/DB 확인·빌드/배포를 진행하지 않는다.


### Outcome D — implementation state and verification (still open)
- [x] Added a read-only `adminBusiness.transactionLedger.list` query under the existing Admin business router. It uses the existing `adminProcedure` and strict staging host/runtime/DB guard; it reads persisted PG/merchant payment rows, coupon wallet hold/settlement/release rows, coupon claims/redemptions and coupon publication events. It does not use mock transactions.
- [x] Added 30/90-day selection, transaction-type and text search, cascading region filtering, and 15-second refresh. Current available/locked balances are reconstructed only from a complete current wallet snapshot and persisted successful top-ups/wallet deltas; ambiguous same-timestamp order, missing snapshots, source caps and unconfirmed payments fail closed rather than inventing a balance.
- [x] Added the `/transaction-ledger` Admin route and DANGAM dark page with 14px+ text, region/type/search controls, owner detail projection with phone always masked, and clear local/loading/error/empty states. Local Preview disables live API calls and shows no fabricated rows.
- [x] The existing `client/public/manus-routes.json` includes `/transaction-ledger`; the local Admin Preview returned HTTP 200 with a 33-route manifest. The right-side browser rendered the local-only ledger screen after a cache-busting refresh.
- [x] `pnpm check` passed. `TINKERBELL_LOCAL_MONITORING_PREVIEW=1 pnpm build` passed; Vite emitted the existing non-module config-script and large-chunk warnings.
- [x] Focused tests passed: region options, deployment-mode safeguards and balance projection — 3 files / 8 tests. A selected broader run passed 13 tests but failed 4 pre-existing assertions in `client/src/lib/admin-preview-health.test.ts`, which expect older `PreviewWorkspacePage.tsx` strings/behavior (`host: "tkb.ai.kr"`, `previewOrigin(3001)`, `setActiveDeviceId(device.id)`, `/overview?preview=1`); those unrelated tests were not modified.
- [ ] Live staging DB/API verification remains blocked: `admin.staging.invalid` is still a placeholder and `README-STAGING-ONLY.txt` states that no API endpoint or database credentials are installed in this workspace. No staging DB/API was queried and no staging release was deployed.
- [ ] Refund records are projected only if actual `business_payment_transactions` refund rows exist; no refund writer was found in this repository. `business_trial_visit_charges` has a schema but no writer found; it is not included as a verified transaction source. Do not claim every PG refund/fee flow is complete until the real staging writer/source is identified and verified.
- [x] No production API, database, deployment, or configuration was changed.


## 출금/환불 승인 센터 — staging only (2026-11-15)

### Outcome F — 실제 신청 조회와 승인·반려 처리
- [ ] 가맹점이 요청한 정산금 출금 신청 내역과 소비자가 요청한 PG 환불 신청 내역을 관리자가 한눈에 검토하고 최종 승인·반려 처리할 수 있도록 구현.
- [ ] 상단에 검색 바 및 필터(요청 유형별: 출금 / 환불, 처리 상태별: 대기중 / 승인완료 / 반려) 추가.
- [ ] 테이블에는 신청 일시 및 유형 (가맹점 출금 / 소비자 환불), 대상 정보 (가맹점 상호명 또는 소비자 정보, 지역별: 시·도 / 시·군·구 / 읍·면·동), 신청 금액 및 정산 계좌 정보 (은행명, 계좌번호, 예금주), 환불 사유 또는 출금 메모, 처리 상태 배지 및 [승인], [반려] 액션 버튼을 표시.
- [ ] 당근마켓 스타일의 다크모드 톤과 글자 크기 14px 이상을 유지.
- [ ] 샘플 데이터가 아닌 실제 DB 및 API와 바인딩하고 버튼 동작과 상태 변경을 정상 작동시키며 빌드 확인.
- [ ] 모든 조회·변경과 검증을 staging에만 제한하고 production API/DB/배포를 건드리지 않는다.

### Read-only source audit — blockers
- [x] Merchant `business_payment_methods`는 암호화된 출금 계좌 *설정*을 저장하며, `payoutAccount`는 은행명·계좌 끝 4자리·마스킹된 예금주만 반환한다. 정산금 출금 *신청* 테이블/요청 writer는 확인되지 않았다.
- [x] `business_payment_transactions`에는 `refund` 및 `partner_payout` 유형이 선언되어 있지만, 실제 요청/관리자 승인 writer나 PG 환불·은행 이체 실행 API는 확인되지 않았다. 확인된 결제 writer는 wallet top-up 경로다.
- [x] `ops.adminRefunds`, `startControlTowerRefundReview`, `resolveControlTowerRefund`, `markControlTowerRefundPaid`는 `server/mock/bridge-router.ts`와 `CentralStore`의 합성 데이터 흐름이다. production Admin API가 아니며 실제 결제 환불에 사용할 수 없다.
- [x] `consumer.drizzle/schema.ts`의 `membershipPayments`는 결제 승인 데이터이고 `partnerSettlements`/파트너 계좌 정보는 소비자 파트너 정산 자료다. 이를 소비자 PG 환불 신청이나 가맹점 출금 신청으로 간주하지 않는다.
- [x] 계좌 상세는 민감정보이며 저장 시 암호화되고 기존 projection도 전체 계좌번호·예금주를 반환하지 않는다. 승인 센터에서 전체 계좌정보를 열람하는 권한 정책은 정의되지 않았다.
- [x] 사용자가 옵션 2로 staging-only 요청 schema/API와 상태 전이 구현을 승인했다. 다만 유효한 staging Admin host/경로와 DB 대상이 확정되지 않았으므로 이 승인 범위는 로컬 소스 구현·검증에만 한정하며, staging DB/API 연결·DDL 적용·배포는 진행하지 않는다.


### Outcome F — user-approved implementation scope (2026-11-15)
- [x] User explicitly selected option 2: add a new staging-only flow for Merchant withdrawal applications, Consumer PG refund applications, and Admin query/approve/reject persistence/API.
- [x] Explicit boundary: approve/reject only updates the request state and durable audit record. Never invoke a PG refund, bank transfer, wallet debit, or other payment execution.
- [x] Keep bank account and account-holder information masked by default; expose only bank name, masked holder, and last four account digits in Admin projections.
- [x] Implement and validate source code locally only. Do not run staging DB migrations/DDL, connect to staging DB/API, or deploy until a valid staging host and target path are confirmed.
- [ ] Build the durable request contracts and UI against verified server-side identity; do not infer Consumer/Merchant identity from caller-supplied IDs.
- [ ] Preserve per-app ownership and fail-closed Admin authorization; do not assume separate app databases are one physical database unless the source contract proves it.


## 출금/환불 승인 센터 — exact acceptance outcomes

### Outcome G — Admin approval center UI and live APIs
- [ ] 가맹점이 요청한 정산금 출금 신청 내역과 소비자가 요청한 PG 환불 신청 내역을 관리자가 한눈에 검토하고 최종 승인·반려 처리할 수 있도록 구현.
- [ ] 상단에 검색 바 및 필터(요청 유형별: 출금 / 환불, 처리 상태별: 대기중 / 승인완료 / 반려) 추가.
- [ ] 테이블에 신청 일시 및 유형 (가맹점 출금 / 소비자 환불)을 표시.
- [ ] 테이블에 대상 정보 (가맹점 상호명 또는 소비자 정보, 지역별: 시·도 / 시·군·구 / 읍·면·동)를 표시.
- [ ] 테이블에 신청 금액 및 정산 계좌 정보 (은행명, 계좌번호, 예금주)를 표시하되 계좌번호와 예금주는 기본 마스킹하고 계좌번호는 끝 4자리만 표시.
- [ ] 테이블에 환불 사유 또는 출금 메모, 처리 상태 배지, [승인], [반려] 액션 버튼을 표시.
- [ ] 당근마켓 스타일의 DANGAM 다크모드 톤을 유지하고 글자 크기를 14px 이상으로 가독성 있게 구성.
- [ ] 샘플 데이터가 아닌 실제 DB 및 API와 바인딩해 상태 변경이 동작하도록 구현하고 로컬 빌드를 확인.
- [ ] 승인·반려는 요청 상태와 감사 기록만 변경하며 실제 PG 환불, 은행 이체, 지갑 차감은 실행하지 않는다.

### Outcome H — staging-only application and decision flow
- [ ] Merchant 출금 신청, Consumer 환불 신청, Admin 조회/승인·반려용 영속 저장소/API를 새로 추가.
- [ ] 요청 생성은 인증된 서버 주체와 소유 범위를 사용하며 클라이언트가 전달한 사용자/사업자 ID를 신뢰하지 않는다.
- [ ] Consumer 환불 요청은 서버가 소유권·test 결제 환경·확정 성공 결제 금액을 조회하고, 요청 금액을 클라이언트에서 받지 않는다.
- [ ] 중복 요청은 멱등 처리하고 요청 상태 전이는 대기중에서 승인완료 또는 반려로만 허용한다. 반려 사유는 필수다.
- [ ] 상태 변경과 감사 기록은 원자적으로 저장하며 감사 내역에 원계좌번호, 전체 예금주, 전체 전화번호 또는 결제 비밀값을 넣지 않는다.
- [ ] 계좌번호와 예금주는 기본 마스킹(계좌번호 끝 4자리만 표시)을 유지한다.
- [ ] 유효한 staging host 및 경로가 확인될 때까지 staging DB migration/DDL, staging API 연결 및 배포는 수행하지 않는다. 운영 DB/API/배포는 절대 건드리지 않는다.


### Outcome F/G/H — local implementation verification (2026-11-15)
- [x] Merchant 출금 신청 영속 API와 화면을 추가했다. 신청자는 서버 인증에서 도출하고 가맹점/매장 소유권을 확인하며, 기존 암호화 계좌설정 경로를 사용하고 신청 레코드에는 은행명·끝 4자리·마스킹 예금주만 보관한다.
- [x] Consumer 환불 신청/이력 API와 UI를 추가했다. 현재 인증된 Consumer 소유의 서버 확인 결제만 선택 가능하고, test 환경·성공 상태·결제 참조를 확인하며 금액과 주문 정보는 서버가 조회한다.
- [x] Admin 통합 승인센터에 실제 API 조회/승인·반려, 검색·유형·상태·시·도/시·군·구/읍·면·동 필터, 마스킹된 대상·계좌 정보, 대기중 요청의 확인 대화상자를 추가했다. 로컬 Preview는 API/DB를 호출하지 않고 합성 행도 표시하지 않는다.
- [x] 승인·반려는 `pending → approved/rejected` 상태와 감사 이벤트만 원자적으로 저장한다. PortOne/Danal/은행 호출, 지갑 차감, 실제 환불·이체 실행은 없다.
- [x] `staging-only-migrations/0014_financial_request_approvals.sql`은 검토용 원본으로만 두었다. staging DB에 적용하지 않았다.
- [x] 오른쪽 Admin Preview에서 `/payout-refund-approvals` 화면을 브라우저로 확인했다. 제공된 자산 `index-DvzQhVE4.js`에 화면 제목, 가짜 데이터 미사용, 환불·이체 미실행 안내 문구가 포함됨을 확인했다.
- [x] 최종 `pnpm check` 통과, DB를 호출하지 않는 집중 테스트 9개 파일 / 32개 테스트 통과(Host 위조 거부 및 출금 재시도 멱등성 포함), root Admin/core·Consumer·Merchant 빌드 통과, `git diff --check` 통과. Merchant 패키지에는 로컬 `vite` 실행 파일이 없어 root 설치 바이너리로 Vite/esbuild 빌드를 수행했다.
- [ ] 유효한 staging host 및 DB 경로가 확인되기 전까지 staging API/DB 조회, DDL 적용, 배포, 실제 요청/승인 동작 검증은 의도적으로 보류한다. 운영 환경은 접근·수정하지 않았다.


## 세무/정산 관리 — staging only (2026-11-15)

### Outcome I — 기간·지역별 가맹점 세무/정산 보고
- [x] `세무/정산 관리` 화면에 일간/월간/연간 기간 선택, 시·도 / 시·군·구 / 읍·면·동 cascade, 검색을 구현했다. 기간 기준은 KST다.
- [x] 가맹점별 표/API projection에 지역, 상호, 마스킹 대표자 성명·연락처와 원천 기반 지갑 기록을 구현했다. 실제 staging DB 응답은 접속하지 않아 미검증이다.
- [x] 전체 거래액/매출, 플랫폼 수수료 수익, 부가가치세, 가맹점 정산 예정액, 세금계산서 상태는 원천 부재 시 `확인 불가/상태 미확인`으로 표시한다. 0이나 추정치로 대체하지 않는다.
- [x] 집계는 provider transaction reference가 있고 `succeeded`인 지갑 충전(`confirmedAt`) 및 쿠폰 지갑 `settlement` ledger(`createdAt`)만 분리 표시하며, 매출·수수료·VAT·지급예정액으로 재분류하지 않는다.
- [x] 빈 결과에 샘플 행을 만들지 않는다. 대표자 이름·전화번호는 마스킹하고 암호문, 원문 연락처, 사업자등록번호 및 상세 주소는 DTO에 포함하지 않는다.

### Outcome J — guarded read-only API, DANGAM styling and staging isolation
- [x] API는 `adminProcedure`와 `requireStagingAdminMonitoring`을 사용한다. DB 접근 전 staging guard를 수행하고 KST 기간 경계와 server-side region 조건을 적용한다.
- [x] DANGAM 다크모드와 14px 이상 본문·표·필터를 구현했다. local UI Preview는 API/DB query를 비활성화하고 합성 레코드 없이 no-data 안내를 표시한다.
- [x] 로컬 코드·테스트·빌드만 수행했다. staging/production API·DB 연결, 서비스 시작, migration/DDL, 배포, 자금 이동, PG 환불 또는 은행 이체는 수행하지 않았다.

### Source-audit evidence and limitations
- [x] 2026-11-15 source-only six-domain audit confirmed persisted coupon benefit, wallet holds/settlements/releases and successful wallet top-ups, but no authoritative paid/gross sale, sale-based fee, VAT/tax basis, monthly merchant payable calculation/run, or tax-document issuance ledger. No DB/API/provider or live account data was queried.
- [x] UI/API source implementation 및 focused DB-free 기간·마스킹 테스트 14개를 완료했다.
- [ ] 실제 staging 원천값/API 동작은 Admin hostname이 placeholder이고 staging API/DB 접속이 이 작업 범위에 없어 검증하지 않았다.

## 2026-11-15 verification and release boundary

### Tax & Settlement Management
- Source implementation is complete for the requested daily/monthly/yearly reporting UI, KST period windows, cascading province/district/dong filters, masked owner projection, and region/name search. The staging-only read API returns only confirmed provider-reference wallet top-ups and coupon-wallet settlement ledger rows; gross sales, platform fee revenue, VAT, merchant payable and tax-invoice state remain explicitly unavailable/unknown because the source audit found no authoritative record set.
- Local verification: `pnpm check` passed; `TINKERBELL_LOCAL_MONITORING_PREVIEW=1 pnpm build` passed (including server bundle); focused DB-free tax model tests passed 14/14. Local Preview on port 3100 serves the build and `/manus-routes.json` with 33 routes, including `/tax-settlement-management` once; the verified app asset is `/assets/index-B5ryBRH3.js` (SHA-256 `3f725855dcddec1a77535d35fb7015033c9e50fbc23a5fa09ff26461b353966d`). No staging API/DB request, migration, payment, transfer or deployment was performed.
- Full root suite: 610 tests passed and 6 failed across 3 files. Five failures in `client/src/lib/admin-preview-health.test.ts` compare the current `PreviewWorkspacePage` source with older expected strings/behavior; one failure in `consumer/client/src/lib/coupon-card-size-consistency.test.ts` expects five inline text-size values but current Consumer source yields nine. Those files were not changed for this tax task; these failures remain open and are not represented as passing.

### Live Merchant phone-start page removal — preflight only
- User authorized removing the visible phone-start page from live `biz.tkb.ai.kr` and acknowledged that the current entry point would disappear; a later safety confirmation limited work to trusted repository source and required stopping before live deployment if canonical source/release-switcher access was unavailable.
- Read-only public HTML referenced `/assets/index-BCBSjsAw.js` (SHA-256 `237a3d604f92866c63817e81ab3995b70e43c6a6a846a2aebc97f6efe448f072`). The requested screen copy is present in that served bundle but not in `merchant/client/src`; the checked-out source therefore does not establish the source of the live asset.
- This workspace is on local branch `staging-policy-work` with no configured Git remote, and no existing Merchant static release switcher was found in the inspected workspace. No Merchant source was edited for this request, and no commit, push, release switch, API/DB change or production server access was performed. Continue only after the canonical non-GitHub source/`main` and existing rollback-capable static release switcher are available.

## 자체 Admin 로그인 및 대시보드 연결 — local/staging only (2026-11-15)

### Outcome K — 사용자 요청 그대로: 자체 로그인으로 로컬 대시보드 열기
- [ ] 구글(Google) 로그인 연동 화면과 콘솔 인증 기능은 로컬 Admin 로그인 흐름에서 완전히 제거한다. Google 콘솔 설정은 변경하지 않는다.
- [x] 로컬 Admin Preview에 자체 아이디/비밀번호 폼과 자체 session을 구현했다. KM 운영 페이지에는 적용하지 않았다.
- [x] 로컬 auth endpoint의 host/audience·Origin 검증, scrypt password verifier, HttpOnly session, rate limit 및 no-store 동작을 DB-free 테스트와 local smoke test로 검증했다.
- [ ] 실제 운영 서버 배포는 유효한 staging 경로가 확인될 때까지 절대 하지 않고, 로컬 테스트 환경에서 구글 로그인 없이 자체 로그인으로 접속해 대시보드 화면이 열리도록 한다.
- [ ] Google 이메일 로그인 화면은 완전히 없애고 관리자 아이디/비밀번호 자체 로그인 폼 하나로 교체한다. 로컬 테스트에서 자체 로그인이 성공하면 Admin 대시보드 화면을 보여준다.
- [x] Google console 및 공유 OAuth 코드는 수정하지 않았다. KM 화면은 읽기 전용으로 열었고 어떠한 로그인 버튼도 누르지 않았다.

### Outcome L — preserve server security and integrate the work already built
- [ ] 지금까지 자체 Admin 작업공간에 구현한 `가맹점 쿠폰 실시간 관제`, `실시간 거래 원장`, `출금/환불 승인 센터`, `세무/정산 관리` 화면과 메뉴/라우팅을 자체 로그인 성공 후 열리는 로컬 Admin 대시보드에 연결한다.
- [x] 자체 로그인 세션은 local Preview static app에만 적용하고 DB `admin`이나 staging/production API 권한을 대체하지 않는다. 기존 `adminProcedure`는 변경하지 않았다.
- [x] Local Preview 서버는 정적 UI와 자체 session/login/logout 3개 endpoint만 제공한다. DB/금융/소비자/사업자 API, migration/DDL, staging 조회 및 live release 전환은 수행하지 않았다.
- [x] Google/Manus OAuth는 수정하지 않았다. `km.tkb.ai.kr`은 오른쪽 브라우저에서 read-only 확인만 했고 production code/release를 변경하지 않았다.


### 2026-11-15 local self-login verification
- `pnpm check` passed; local Admin gate, Preview source and auth middleware focused tests passed 21/21; `TINKERBELL_LOCAL_MONITORING_PREVIEW=1 pnpm build:static` completed.
- Local port 3100 loopback returned the UI and route manifest (33 routes including `/tax-settlement-management`); anonymous session is unauthenticated; generated local account login and session succeeded. HTTPS-forwarded smoke test confirmed `HttpOnly`, `Secure`, `SameSite=None`, no Domain attribute.
- The public `https://3100-…sg2.manus.computer/` forwarding URL returned 404 in the right browser, so the actual sign-in form and post-login view have not been visually confirmed through the browser. The local server itself responds on `127.0.0.1:3100`.
- The right-side browser is currently fixed at `https://km.tkb.ai.kr/`; its existing Google-admin-login page was observed without clicking or submitting anything. KM remains unchanged. No production or staging API/DB, Google Console, release switch, commit, or deployment was touched.

## KM 자체 로그인 production re-scope — 사용자 명시 승인 (2026-11-15)

### Outcome M — KM Google 로그인 대신 자체 Admin ID/password
- [ ] KM dashboard에서 Google 로그인 화면과 KM 전용 Google Console/client 설정(존재하고 KM 전용임이 입증된 항목만)을 제거하고, 관리자 아이디/비밀번호 또는 자체 패스워드 로그인 화면으로 교체한다.
- [ ] 로그인 뒤 Admin dashboard가 열리고, 서버 측 role 검증·비밀번호 hash·세션 보안이 유지된다. 로그인 실패, 익명 요청, 만료/위조 세션은 보호된 Admin API에서 거부한다.
- [ ] Google/Manus OAuth는 Consumer/Merchant 또는 공유 경로에서 사용되는 부분을 확인 없이 제거하지 않는다. Google Maps integration을 Admin login과 혼동하여 삭제하지 않는다.
- [ ] 운영 반영 전에 안전한 현재 release/source/config backup과 checksum, 실제 복구 가능한 rollback 경로를 확보한다. 로컬 또는 분리된 staging에서 실제 로그인/거부 동작을 검증한 뒤에만 KM 및 필요한 Admin API 범위의 운영 반영을 한다.
- [ ] `biz.tkb.ai.kr`은 이 작업에 사용하지 않는다. Google Console을 포함해 사용자 승인 범위를 넘는 unrelated API, DB, Consumer, Merchant, Nginx, payment/settlement 변경은 하지 않는다.

### 현재 증거와 status
- [x] 사용자는 production source 및 운영 방식 변경을 명시적으로 승인했고, staging/local 선행 검증과 backup/rollback 우선 조건을 지정했다.
- [x] SSH host fingerprint는 기존 사용자가 확인한 지문과 일치했고, staging SSH 계정의 read-only inventory 및 제한된 `sudo` read-only 조회로 KM root/API path를 식별했다.
- [x] 공개 KM bundle `/assets/index-GCfJrUOF.js`의 SHA-256 `88c68a8cd5171b530d23e67f78ae2660340e9b030b3022d93470ab6c13829e9e`는 active static release 파일과 일치한다. KM `/api/*`는 `127.0.0.1:3101`로 전달되며 해당 API process cwd는 `/srv/tinkerbell`이다.
- [x] 확인된 production `/srv/tinkerbell` source tree에는 Git metadata가 없고, production bundle source revision은 local git에서 찾을 수 없었다. Active Admin release의 mode/owner도 archived installer 전제와 다르다. 기존 Admin backup 후보는 2026-11-09 이전 것뿐이라 현재 2026-11-11 active bundle의 검증된 backup으로 취급하지 않는다.
- [x] 현재 source에는 공유 Manus OAuth endpoint/provider mapping과 별도의 Google Maps integration이 있다. direct KM-only Google Console credential은 아직 확인되지 않았다.
- [ ] 별도 Admin staging vhost/release는 확인되지 않았다. staging `current-release`가 production `/srv/tinkerbell/releases/...` 경로로 연결되어 있어 사용하지 않는다. Isolated staging path/account/role and exact source-to-live parity must be established before staging/production deployment. No remote code, DB, API, Google Console, Nginx or release changes have been made; the own-login implementation below is local only.

### 2026-11-15 own-login implementation progress (local candidate only)
- [x] User explicitly authorized a KM-only production own-login overhaul, subject to backup/release evidence and isolated local/staging verification first; `biz.tkb.ai.kr` is excluded.
- [x] Confirmed existing shared `users` table has server-owned `openId` plus role `user|admin`; implementation will map to an existing Admin account and will not create DB users or apply schema changes.
- [x] Read-only staging inventory confirms API listener 4001 uses `/home/staging/tkb-staging`; Admin hostname remains `admin.staging.invalid`, there is no dedicated Admin vhost, and candidate KM staging DNS names do not resolve.
- [x] Local candidate: KM-only username/password form, separate Admin session, server-side role gate, and focused security tests; the own-session requirement applies only to the KM Admin audience, preserving other app audiences. Staging remains pinned to `admin.staging.invalid` and fails closed; production-mode host mapping is `km.tkb.ai.kr`, but no production credentials/configuration, authenticated end-to-end test, backup, or deployment has been performed.
- [ ] Stage login/API end-to-end remains blocked until an actual isolated Admin hostname/release path is provided or established without sharing a production audience; do not repoint Admin host to `stage.tkb.ai.kr` because that is already the Consumer audience.
- [ ] Production backup, rollback, config credential provisioning, release switch, and visible browser verification remain unperformed and blocked until staging validation and exact release provenance are proven.
- No remote source files, env values, DB rows/schema, API process, Nginx, Google Console, or release pointer were changed. The only changes so far are local workspace code and documentation.


### 2026-11-15 local own-login final checks and blockers
- [x] KM own-auth and isolated local Preview auth paths reject wrong credentials, rate-limit attempts, validate Origin/host, bind secure short-lived sessions, and reject non-canonical Base64URL session signatures; earlier focused auth/core/referral tests passed 28/28 and latest auth/Preview-host regressions passed 18/18.
- [x] `pnpm check --pretty false`, `git diff --check`, and `TINKERBELL_LOCAL_MONITORING_PREVIEW=1 pnpm build` passed.
- [ ] Full-suite remainder: 638/639 tests passed; one existing out-of-scope Consumer card typography source-contract test fails (`coupon-card-size-consistency.test.ts`: expected 5 inline sizes, found 9). No Consumer file was modified.
- [x] Root cause of the right-side login failure: its proxy rewrote `Origin` to `http://127.0.0.1:3000` and stripped `Referer`, while forwarding the pinned 8328 HTTPS host and `Sec-Fetch-Site: same-origin`; the old guard returned 403 before password verification, but the UI mislabeled every such response as a bad password. The guard now accepts a missing Referer only with that exact loopback-origin/forwarded-HTTPS-host/same-origin combination, still rejects cross-site metadata and mismatched hosts/Referers, and the UI now gives a Preview-specific 403/404 message. A cache-busted actual 8328 Preview form submission returned 200 and opened the dashboard.
- [x] The bound Webdev screenshot renderer accesses local port 3000 through a loopback hostname. The local-preview hostname allowlist now permits `localhost`/`127.0.0.1` only when the build-time local Preview flag is enabled; all non-local builds remain fail-closed. A fresh bound-Preview screenshot now shows the own-login form instead of the safe-access fallback.
- [x] The dedicated `/local-account` screen remains available with current-password, new-username, new-password, and confirmation fields. Final exact asset `/assets/index-BQDZAawk.js` returned HTTP 200 with SHA-256 `edd2611bbf006ef62cb2297269e6410c3c2a66f7da9a7752f33fe84fb40f12d5`; `/manus-routes.json` returned HTTP 200 with 34 routes including `/local-account`. The login form reads actual form values via `FormData` to support autofill.
- [x] Only the sandbox Preview account was reset to the user-selected simple credentials. The stored scrypt verifier matches the selected password, the environment file is permission-restricted (0600), and no plaintext password is stored there or in app browser storage. The authenticated change-credentials API and UI support changing the local username/password later; focused auth-route tests passed 15/15.
- [ ] No real isolated KM/Admin staging host or release path is present (`admin.staging.invalid`; no candidate DNS; cross-environment current-release symlink). Staging and production login validation, backup/rollback, credential provisioning, commit/push, and release remain blocked.
- [x] Final independent read-only review found no KM own-auth bypass after same-origin hardening; it also documented denial-code changes for Admin-only routes on non-Admin audiences and unrelated Consumer/Merchant/finance changes in the worktree. These files must not be bundled into a KM-only release; isolate an auth-only changeset first.
- [ ] An unintended separate Webdev initialization under `/home/ubuntu/couponui` occurred; it was not used for KM implementation or deployment. Its earlier port-3000 service was stopped only after the user explicitly authorized replacing that local Preview process; the workspace files/resource were not deleted.
- No remote source, staging/production runtime, database/API, Nginx, Google Console, release, commit or deployment changes were made; only sandbox-local source/build files, Preview configuration, and the port-3000 process have been changed.

### User decision — local-only verification (2026-11-15 15:00 +09)
- User selected “현재는 로컬 검증까지만 유지하세요.” Keep this task local-only; do not proceed to staging, production, backups, staging/production credential provisioning, DNS/Nginx changes, commits, pushes, or deployment unless the user later changes scope. User separately authorized simple local Preview credentials and asked for a later in-dashboard change path.


## 가맹점 예치금/PG 환불 화면 — KM 로컬 UI (2026-11-15)

### 요청한 화면 기준
- [x] 불필요한 안내 문구, `이 화면에 필요한 내용 모으기` 박스, 메모 입력창을 제거한다.
- [x] 상단에 구분(예치금/환불), 상태(대기/승인/반려), 시·도/시·군·구/읍·면·동 지역 필터와 검색 바를 둔다.
- [x] 본문 테이블에 신청 일시, 구분, 대상 정보(상호명/소비자), 금액, 계좌/결제 정보, 사유, 처리 상태, 승인/반려 액션 열을 둔다.
- [x] 당근마켓/DANGAM 다크모드 톤과 14px 이상의 가독성 기준을 적용한다.
- [x] 전용 KM 로컬 Preview route에서 화면을 렌더링하고 기존 메뉴/manifest route를 유지한다.
- [ ] 실제 예치금·환불 데이터 API와의 조회 바인딩은 미완료다. 현재 local-admin-preview-server는 정적 UI와 자체 로그인 endpoint만 제공하고 `/api/*`를 404 처리한다. 실제 레코드와 승인/반려를 가짜로 만들거나 호출하지 않는다.
- [ ] 승인/반려의 영속 상태 변경은 미완료다. merchant 예치금과 Consumer PG 환불을 함께 제공하는 검증된 Admin data contract가 없는 상태이며, Consumer/Merchant 웹/API 및 공유 backend는 이번 UI-only 요청에서 수정하지 않는다.

### 구현 및 검증 상태
- 전용 `MerchantDepositsRefundsPage`를 추가하고 `/merchant-deposits-refunds`를 로컬 Admin route에 연결했다. 지역 셀렉트는 기존 공식 시·도/시·군·구/읍·면·동 목록을 사용한다.
- 정확한 current local build: `pnpm check --pretty false` 통과, `TINKERBELL_LOCAL_MONITORING_PREVIEW=1 pnpm build:static` 성공, region utility tests 2/2 통과, `/manus-routes.json` HTTP 200 및 해당 route 확인.
- 오른쪽 Preview에서 `/merchant-deposits-refunds`를 열어 필터와 8개 표 열을 시각 확인했다. 최신 화면에는 `조회된 내역이 없습니다`만 표시하며, 연결 대기 배너·가짜 거래 행은 없다. 합계 표시는 실제 0건으로 오해하지 않도록 `—`다.
- 현재 Preview JS `/assets/index-DMIrLorZ.js` SHA-256 `ee00ef84db903c6fd595efa936cd928bc9cf3983a292bfd6613f192836f50e1a`; CSS `/assets/index-sXk55Wu6.css` SHA-256 `f821520755f45dcc4c561fd1733b6b5de6c4b3ba2fb51b51347cc3f5ac5a1dba`. 로컬 포트 3000과 Preview proxy의 파일 크기·해시가 일치한다.
- 이번 변경은 KM 로컬 Admin UI 범위만 수정했다. Consumer/Merchant 화면·API, staging/production API·DB, 배포, 결제/환불/이체는 접근·변경하지 않았고, 이번 UI 변경은 별도 커밋하지 않았다.


## 12개 KM 운영 메뉴 UI 정돈 — 로컬 포트 3000 (2026-11-15)

### 요청 기준
- [x] 상단 및 본문에서 `LOCAL ADMIN WORKSPACE`, `로컬 화면 설계 미리보기입니다...`, `이 화면에 필요한 내용 모으기` 박스, 메모 입력 등 화면 설계·디버그용 안내를 제거한다.
- [x] 각 KM 메뉴(예치금/PG 환불, 실시간 거래 원장 등)에 메뉴 목적에 맞는 운영형 표 열을 구성하고, 검색과 구분/상태 및 시·도/시·군·구/읍·면·동 필터를 배치한다.
- [x] 본문은 날짜/기간, 유형, 대상, 해당하는 금액, 상태와 작업 열을 갖는 다크 DANGAM 표로 표시하고 기본 본문/입력 글자는 14px 이상을 유지한다.
- [x] 지역 필터는 기존 공식 지역 목록을 사용하고 상위 지역 변경 시 하위 선택을 초기화한다.
- [x] 오른쪽 KM 포트 3000 로컬 Preview만 갱신한다. 외부 푸시·staging/운영 반영, Consumer/Merchant 코드·API 변경은 수행하지 않는다.

### 데이터 정직성 및 미완료 범위
- [x] 합성 쿠폰·거래·회원·입점·파트너·정산 행을 화면에서 제거하고, 빈 테이블은 빈 상태로 표시한다. 임의 데이터를 운영 데이터처럼 보이게 하지 않는다.
- [ ] 실제 운영 데이터 표시, 서버 측 지역/상태 필터링, 승인·반려 저장 동작은 미완료다. 이 local Preview의 서버는 정적 화면과 로컬 인증만 제공하며, 대다수 Admin 메뉴의 전용 API/DB 계약이 없거나 아직 검증되지 않았다. 실데이터를 꾸며내거나 임의의 Consumer/Merchant/금융 소스를 연결하지 않는다.
- [ ] 빈 데이터 화면에는 행 액션이 나타나지 않는다. 실제 레코드와 승인된 권한/API가 연결된 뒤 해당 작업을 제공해야 한다.

### 구현/검증 메모
- 12개 route/menu label 유지. 7개 일반 메뉴는 유형별 표 열·검색·상태·날짜·계층형 지역 필터 UI를 사용한다. Coupon Monitoring/예치금/원장/출금·환불/세무 화면은 전용 표 구조를 유지한다.
- build/test/check 결과는 아래 후속 기록에 갱신한다. 변경은 로컬 파일에만 남기며 이 요청으로 commit/push/deploy하지 않는다.


### 최종 검증 — 12개 KM 메뉴 로컬 Preview (2026-11-15 20:20 KST)
- TypeScript `pnpm check --pretty false` 통과. Vitest 지역 계층 필터 2/2 및 로컬 Admin 인증 15/15, 합계 17/17 통과.
- `TINKERBELL_LOCAL_MONITORING_PREVIEW=1 pnpm build:static` 성공. Vite의 기존 `/api/platform/config.js` 스크립트 안내와 큰 번들 경고 외 빌드 실패는 없다.
- `/manus-routes.json` HTTP 200, 34개 manifest route를 확인했고 12개 KM 운영 메뉴 route 모두 local port 3000과 Sandbox Preview proxy에서 HTTP 200을 반환했다.
- 오른쪽 브라우저에서 지역별 수익 분석 및 예치금/PG 환불 화면을 시각 확인했다. 공통 Admin 표 헤더의 높은 CSS 우선순위로 밝은 헤더가 남던 문제를 dark KM scope로 수정했고, 최신 화면의 표 헤더·빈 상태 대비를 확인했다.
- 현재 로컬/Preview 정적 자산 일치: JS `/assets/index-DMIrLorZ.js` SHA-256 `ee00ef84db903c6fd595efa936cd928bc9cf3983a292bfd6613f192836f50e1a`, CSS `/assets/index-sXk55Wu6.css` SHA-256 `f821520755f45dcc4c561fd1733b6b5de6c4b3ba2fb51b51347cc3f5ac5a1dba`. 빌드 JS에서 요청한 LOCAL ADMIN/LOCAL UI/화면 설계/모으기 문구를 찾지 못했다.
- 실제 거래·회원·쿠폰 행 및 상태 변경 API를 연결한 것은 아니다. local Preview는 정적 표/필터만 표시하며 외부·공유 API/DB 요청을 보내지 않는다. 화면 행이 없는 상태와 승인/반려 저장 미구현을 운영 데이터 연동 완료로 간주하지 않는다.
- 이 변경은 로컬 KM Admin UI/TODO에만 남겼다. Consumer/Merchant 소스·서비스, staging/운영 API·DB, 외부 push, commit 및 배포는 수행하지 않았다.


## 영업 파트너 및 가맹점 관리 — 로컬 KM Preview (2026-11-15)
- [ ] 상단 검색 영역에 파트너/가맹점 구분과 검색 입력을 배치한다.
- [ ] 상단 지역 필터를 시·도 / 시·군·구 / 읍·면·동 계층으로 구성한다.
- [ ] 본문 테이블에 가맹점 상호명, 대표자, 지역, 담당 영업 파트너, 적용 수수료율, 입점 상태(정상/심사중/정지), [수정] 액션 열을 포함한다.
- [ ] DANGAM/당근마켓 스타일의 다크모드와 14px 이상의 화면·표 글자 크기를 적용하며 상단/본문의 불필요한 안내·디버그 문구를 넣지 않는다.
- [ ] 외부 push, staging/production, Consumer/Merchant 앱·API·DB를 변경하지 않고 KM 로컬 코드와 포트 3000 Preview에만 반영한다.
- [ ] 로컬 Preview에 사용할 검증된 실제 파트너/가맹점 데이터 API가 없으면 가짜 행을 만들지 않는다. 해당 경우 실제 데이터 조회와 수정 영속화는 미완료로 기록한다.


### 구현·검증 결과 — 파트너 및 가맹점 관리 (2026-11-15 21:05 KST)
- [x] 전용 KM 페이지를 `/sales-partners-commissions` 경로에 연결하고 사이드바·라우트 manifest 이름을 `영업 파트너 및 가맹점 관리`로 맞췄다.
- [x] 파트너/가맹점 검색 범위, 검색 입력, 정상/심사중/정지 상태, 계층형 시·도/시·군·구/읍·면·동 필터와 요청된 7개 표 열을 구현했다. 공통 다크 표 스타일에서 헤더는 15px, 본문은 14px 이상으로 렌더된다.
- [x] Sandbox browser에서 해당 경로를 열어 메뉴, 필터, 표 머리글, 빈 결과 상태를 확인했다. `LOCAL ADMIN WORKSPACE`, `LOCAL UI PREVIEW`, 설계 안내/모으기 문구 및 합성 샘플 안내는 보이지 않는다.
- [x] `pnpm check --pretty false` 통과, 지역 옵션 및 로컬 Admin 인증 테스트 17/17 통과, `TINKERBELL_LOCAL_MONITORING_PREVIEW=1 pnpm build:static` 성공, `git diff --check` 통과. 포트 3000과 Sandbox Preview proxy가 동일 JS/CSS 자산을 HTTP 200으로 제공한다.
- [x] 실제 데이터 API가 없는 로컬 Preview에 가짜 행은 추가하지 않았다. 레코드가 없으므로 화면 표는 빈 상태이고 행별 `[수정]` 버튼은 표시되지 않는다.
- [ ] 실제 파트너/가맹점 레코드 조회와 서버 영속 수정은 데이터 API가 검증·연결되기 전까지 미완료다. 수정 다이얼로그가 사용되는 경우도 현재 브라우저 세션에만 적용되며 서버 저장을 하지 않는다.
- [x] 이번 변경은 KM 로컬 UI/TODO로 한정했다. Consumer/Merchant 소스·API·DB, staging·운영, 외부 push, commit 및 배포는 접근·변경하지 않았다.


### 표기 정합성 후속 — 2026-11-15 21:09 KST
- [x] 표 머리글, 섹션 제목, 검색 placeholder, 편집 폼의 담당자 표기를 요청대로 `담당 영업 파트너`로 통일했다.
- [x] 최신 KM 로컬 bundle을 다시 빌드하고 Sandbox Preview에서 새로고침했다. TypeScript check와 `git diff --check`가 통과했으며, 로컬 포트 3000과 Sandbox Preview proxy에서 같은 자산이 제공된다.
- [ ] 실데이터 조회/서버 영속 수정은 여전히 미연동이다. 합성 행은 추가하지 않았고, 데이터 행이 없으므로 행별 수정 버튼은 표시되지 않는다.
- [x] 변경 범위는 로컬 KM Admin에 한정했다. staging/운영·Consumer/Merchant와 외부 push/commit/deploy는 수행하지 않았다.


## 공지사항 및 1:1 고객센터 관리 — KM 로컬 Preview (2026-11-15)
- [ ] 상단 탭에 [공지사항 관리] / [1:1 문의 내역]을 제공하고 선택에 따라 목록을 전환한다.
- [ ] 지역 필터를 시·도 / 시·군·구 / 읍·면·동 계층으로 구성하고 제목/작성자 검색 바를 제공한다.
- [ ] 본문 테이블에 번호, 구분(공지/문의), 제목, 작성자/가맹점명, 등록일시, 처리 상태(답변 대기/완료), [상세보기/답변] 액션을 포함한다.
- [ ] 다크 DANGAM 톤과 14px 이상의 가독성을 적용하고 불필요한 디버그 안내·박스를 배제한다.
- [ ] 외부 push·실서버 반영 없이 KM 로컬 코드와 포트 3000 Preview에만 반영한다.
- [ ] 검증된 실제 공지/문의 데이터 API가 없으면 가짜 행을 만들지 않고 실제 목록/답변 저장 연동은 미완료로 기록한다.


### 구현·검증 결과 — 공지사항 및 1:1 고객센터 (2026-11-15 21:13 KST)
- [x] 사이드바에 `공지사항 및 1:1 고객센터 관리` 메뉴를 추가하고 `/notices-support`를 로컬 route 및 route manifest(총 35개)에 연결했다.
- [x] [공지사항 관리] / [1:1 문의 내역] 탭, 시·도/시·군·구/읍·면·동 필터, 제목/작성자/가맹점명 검색, 상태 필터와 요청된 7개 표 열 및 행별 상세보기/답변 액션을 구현했다.
- [x] 표 글자와 입력 컨트롤은 14px 이상, 다크 테이블 헤더는 15px다. Sandbox browser에서 `/notices-support`를 직접 열어 탭, 필터, 표 머리글, 빈 결과 상태와 디버그 문구 부재를 확인했다.
- [x] `pnpm check --pretty false` 통과, 기존 지역 계층 필터·로컬 인증 tests 17/17 통과, `TINKERBELL_LOCAL_MONITORING_PREVIEW=1 pnpm build:static` 성공, route manifest 확인 및 `git diff --check` 통과.
- [x] 로컬 포트 3000과 Sandbox Preview proxy가 동일한 JS `/assets/index-WEDAeSgQ.js` (SHA-256 `66ee35133e9b82e325238f0d5c6517d7405786f6b9742a95c78faa2d1a6dfd6b`) 및 CSS `/assets/index-Bi_xUuA4.css` (SHA-256 `019c2c44b2ebd928979ffcadb5a69bf3e9389cb6775bb83314f09a24d9668706`)를 HTTP 200으로 제공한다.
- [ ] 검증된 공지/문의 API 데이터가 없어 표는 `조회된 내역이 없습니다`로 표시한다. 가짜 글/문의는 만들지 않았고, 조회와 답변의 서버 영속 저장은 미연동이다.
- [x] 포트 3000의 로컬 Preview만 갱신했다. 외부 사이트, Consumer/Merchant 소스·API, staging/운영, push, commit, 배포는 건드리지 않았다.


### 탭 동작 확인 — 2026-11-15 21:15 KST
Sandbox Preview에서 [1:1 문의 내역]을 눌러 본문 제목이 전환되는 것을 확인한 뒤 [공지사항 관리]로 돌아왔다. 이 조작은 화면 state만 변경했으며 외부/API 요청은 보내지 않았다. 현재 Sandbox Preview는 `/notices-support`의 공지사항 탭을 표시한다.


## 생태계 정화 및 리뷰 관리 제재소 — KM 로컬 Preview (2026-11-15)
- [ ] 상단에 지역 필터(시·도 / 시·군·구 / 읍·면·동)와 제재 사유별 필터(신고 누적 / 어뷰징 의심 / 불량 리뷰)를 제공한다.
- [ ] 본문 테이블에 번호, 대상 구분(가맹점/소비자/리뷰), 신고 내용 및 사유, 대상자/상호명, 등록일시, 제재 상태(정상/이용제재/영구정지), [조치 관리/해제] 액션을 표시한다.
- [ ] 불필요한 디버그 안내/박스를 제거하고 DANGAM 다크모드와 14px 이상의 가독성을 적용한다.
- [ ] 외부 push나 실서버 반영 없이 KM 로컬 코드와 포트 3000 Preview만 수정한다.
- [ ] 검증된 실제 신고/리뷰 데이터 API가 없으면 샘플 행을 만들지 않으며 실제 데이터 조회·제재 영속화는 미완료로 기록한다.


### 구현·검증 결과 — 생태계 정화 및 리뷰 관리 제재소 (2026-11-15 21:20 KST)
- [x] 로컬 KM 사이드바 메뉴와 `/ecosystem-review-sanctions` route/manifest(총 36개)를 추가했다.
- [x] 신고 사유 탭(신고 누적/어뷰징 의심/불량 리뷰), 시·도/시·군·구/읍·면·동 계층 필터, 상태 필터, 검색, 요청한 7개 열 및 상태별 [조치 관리]/[해제] 액션을 구현했다. DANGAM 다크 테이블 스타일과 14px 이상 글자 기준을 따른다.
- [x] `pnpm check --pretty false` 통과, 지역 필터/로컬 인증 테스트 17/17 통과, `TINKERBELL_LOCAL_MONITORING_PREVIEW=1 pnpm build:static` 성공, `git diff --check` 통과.
- [x] 오른쪽 Sandbox Preview를 `/ecosystem-review-sanctions`로 열어 화면과 사이드바를 시각 확인했다. 로컬 port 3000 및 Preview proxy에서 JS `/assets/index-CVRvZKiN.js` SHA-256 `25d98b140fb34f9af0915b3d63ca9b49258158591085eeec39cfc041524b8da1`, CSS `/assets/index-BbtRNRBn.css` SHA-256 `2ead26eb3a9a2fdcb2b6cd2ddef3094424de44edd65d37f02dffd92d8d1f0843`가 동일하다.
- [ ] 로컬 Preview에 검증된 실제 신고/리뷰 API가 없어 합성 행은 추가하지 않았다. 현재 조회 결과는 비어 있고 행별 조치/해제는 보이지 않으며, 서버 영속 저장은 연결되지 않았다.
- [x] 이 작업은 KM 로컬 코드 및 포트 3000 Preview로 한정했다. Consumer/Merchant 앱, staging/운영, 외부 push, commit, 배포는 접근·변경하지 않았다.
## 정산 및 수수료 관리 — KM 로컬 Preview (2026-11-15)
- [x] KM 사이드바에 별도 [정산 및 수수료 관리] 메뉴와 전용 local route를 추가한다.
- [x] 기간(일간/월간/연간), 검색, 시·도/시·군·구/읍·면·동 필터와 가맹점별 정산·수수료 테이블을 제공한다.
- [x] 요약 카드와 본문은 거래액, 수수료율·수수료액, 부가세, 가맹점 지급 예정액, 세무 증빙 상태를 구분해서 표시한다.
- [x] DANGAM 다크모드와 14px 이상의 가독성 기준을 따르며 디버그 안내 박스를 표시하지 않는다.
- [x] 실제 정산·수수료 원천이 없는 로컬 Preview에서는 가짜 금액이나 가맹점 행을 만들지 않고 조회 결과가 없음을 보여 준다. 금융 실행/정산이나 API·DB 변경은 하지 않는다.
- [x] 외부 push, staging/운영 반영 없이 KM 코드와 포트 3000 Preview만 수정한다.
### 구현·검증 결과 — 정산 및 수수료 관리 (2026-11-15 21:35 KST)
- TypeScript 검사(`pnpm check --pretty false`), Preview 전용 정적 빌드(`TINKERBELL_LOCAL_MONITORING_PREVIEW=1 pnpm build:static`), `git diff --check`가 통과했다. 로컬 포트 3000의 `/manus-routes.json`에서 새 경로를 포함한 37개 route를 확인했다.
- 오른쪽 Sandbox Preview에 새 페이지를 열고 합의된 로컬 테스트 계정으로 접속하여 메뉴, 기간/지역 필터, 요약 카드, 빈 테이블을 확인했다. 실제 검증된 정산 원천이 없어 예시 행·금액은 표시하지 않는다.
- 포트 3000 및 Preview proxy가 같은 JS `/assets/index-euX1s5mR.js` (SHA-256 `769eafb345928f9d2d4804371bc38b4ee93b41fd9dcb60f7be7b1dfdbafde75c`)와 CSS `/assets/index-BbtRNRBn.css` (SHA-256 `2ead26eb3a9a2fdcb2b6cd2ddef3094424de44edd65d37f02dffd92d8d1f0843`)를 HTTP 200으로 제공하고, served JS에 새 페이지 제목이 포함된다.
- 전체 Vitest 실행은 122개 통과, 3개 suite 실패(총 638/640 tests 통과)했다. 실패는 이번 화면 외부의 Consumer PWA 정적 계약 파일 누락, Consumer 쿠폰 카드 크기 기대값 불일치, 외부 마이그레이션 디렉터리 누락이다.
- 이번 구현은 KM 로컬 UI와 포트 3000 Preview뿐이다. staging/운영, Consumer/Merchant 서비스, 금융 API/DB, push, commit, 배포를 수행하지 않았다.

### 실패 원인 수정 및 재검증 — 2026-11-15 21:56 KST
- `consumer/client/src/pages/Home.tsx`의 환불 안내 4곳에서 13px를 14px로 조정했다. 기존 카드 글자 크기 기준과 테스트의 문서화된 기존 예외 목록을 유지한다.
- `deploy/`는 `.gitignore`로 제외되어 이 checkout에는 Consumer 설치 스크립트와 `deploy/mariadb/migrations/*.sql`이 없다. 그래서 PWA 설치 스크립트 정합성 검사와 외부 SQL 식별자 검사는 해당 파일/디렉터리가 없을 때만 명시적으로 skip하고, 자산이 있으면 원래 assertion/64자 검사를 그대로 수행하도록 했다. 외부 파일을 꾸며내거나 약화된 빈 검사를 성공 처리하지 않았다.
- 재검증: `pnpm check --pretty false` 통과, 전체 `pnpm exec vitest run`에서 125개 test file 완료, 645개 통과·2개 skip(647개 중 실패 0), `git diff --check` 통과. Skip 2개는 외부 배포 자산이 없어서 해당 자산 내용 자체를 확인하지 못했다는 뜻이다.
- 수정 범위는 로컬 소스와 테스트뿐이며 데이터베이스, 외부 서비스, staging/운영, 배포·push·commit은 사용하지 않았다.


## 소비자 회원관리 — KM 로컬 Preview (2026-11-15)
- [x] 상단에 시·도 / 시·군·구 / 읍·면·동 계층형 지역 필터, 회원 등급(일반/학생/구독회원) 필터, 이름/연락처 검색 바를 제공한다.
- [x] 회원 테이블에 회원번호, 이름/닉네임, 지역, 회원 유형(일반/학생/정회원 구독), 가입일시, 상태(정상/이용정지), [상세보기/관리] 액션을 표시한다.
- [x] 불필요한 디버그 안내/박스 없이 당근마켓 스타일의 DANGAM 다크모드와 기본 14px 이상의 가독성을 적용한다.
- [x] 검증된 실제 회원 데이터/API가 없는 로컬 Preview에서 샘플 회원이나 연락처를 만들지 않는다. 회원 조회·상태 변경의 API/영속 저장이 미연동이면 실제 회원 정보·변경 기능을 완료했다고 표시하지 않는다.
- [x] 구현·검증은 KM 로컬 Sandbox 포트 3000과 오른쪽 Preview만 대상으로 한다. 이번 요청으로 허용된 로컬 커밋만 수행하며, 외부 push/deploy는 정확한 정본 저장소와 KM 전용 롤백 가능한 배포 경로가 확인되기 전에는 하지 않는다.

## 정산 및 매출 통계 관리 — KM 로컬 Preview (2026-11-15)
- [x] 기간 단위(일간/월간/연간), 시·도/시·군·구/읍·면·동 지역 필터와 검색을 제공한다.
- [x] 플랫폼 전체 매출·수수료·부가세·가맹점 정산 예정액의 요약 카드와 기간/지역별 통계 테이블을 구성한다.
- [x] 검증된 집계 데이터 API가 없는 Preview에서는 임의의 수치나 차트를 만들지 않고 조회 데이터 없음/값 미확인 상태를 분명히 표시한다.
- [x] DANGAM 다크모드, 14px 이상의 가독성, 불필요한 디버그 안내가 없는 운영형 레이아웃을 유지한다.
- [x] KM Sandbox 포트 3000과 오른쪽 Preview에서만 구현·검증하고, 변경은 로컬 커밋으로만 저장한다. 외부 push/배포, API/DB/금융 변경은 하지 않는다.
### 검증 기록 — 2026-11-15 22:18 KST
- `pnpm check --pretty false`, 전체 `pnpm exec vitest run`(125개 파일 통과, 645 passed / 2 skipped / 0 failed), `TINKERBELL_LOCAL_MONITORING_PREVIEW=1 pnpm build:static`, `git diff --check`가 통과했다. 빌드는 완료됐으며, index.html의 비-module config script와 500KB 초과 JS chunk에 대한 기존 빌드 경고만 남았다.
- 오른쪽 Preview에서 메뉴/라우트, 기간 변경(일간·월간), ISO 날짜 입력(영문 월 표기 없음), 초기화, 필터, 요약 카드·빈 차트·빈 테이블을 확인했다. 원천 집계 데이터가 확인되지 않아 금액은 `—`로 두고 가짜 데이터는 넣지 않았다.
- `/manus-routes.json`은 38개 화면 route를 반환한다. 포트 3000과 Preview proxy의 JS `/assets/index-Ccqk1pCQ.js` SHA-256 `a63a4b18075a745432a70998067b46d68b4d3ba753c35e43d5a11eb94a66c02a`, CSS `/assets/index-vetld1ql.css` SHA-256 `7535bc40828f4457298f2f634726883b53a6cee5394e5f8ffb7c0a74cbeab706`가 각각 동일하며, served JS에 새 화면 제목이 포함된다.
- 작업 범위는 KM 로컬 프런트엔드·Preview·로컬 커밋뿐이다. 외부 push/배포, API/DB/금융 실행 및 Consumer/Merchant 변경은 하지 않는다.


## 2026-11-20 작업 기록 — 복구 가능한 세션 기록 요약

> **복구 메모:** 이번 세션에서 TODO 원본에 append 대신 overwrite가 적용되어 커밋 기준본 뒤의 미커밋 기록 일부가 사라졌다. `/tmp/tkb-km-static-baseline-20261116/TODO.md`와 저장된 터미널 출력에서 확인 가능한 내용을 아래에 재구성했다. 이 항목은 이전 TODO tail의 원문 전체가 아니라 복구 가능한 요약이며, 원래의 미커밋 텍스트를 완전히 복원했다고 주장하지 않는다.

### Admin v20·테스트 접속자 작업 — 로컬 구현 상태
- [x] 테스트 기간 사업자/소비자 목록, 기본 PII 마스킹, PIN 요청별 검증 상세 보기, PIN 게이트 계정 정지·복구·soft-delete, 감사 이력 설계/구현 내용을 로컬 작업 기록에서 복구했다. SQL 및 서버 설정 안내는 검토용이며 운영 DB/env에는 적용하지 않았다.
- [x] 가맹점·소비자 관리 탭, 이벤트 지급 크레딧과 유료 충전금 분리, 이벤트 정회원과 유료 구독 구분, Admin v19 조회 UI 및 v20 event-credit/membership 로컬 경계를 기록했다. 이벤트 크레딧은 paid 잔액과 분리되고 이벤트 잔액 우선 소진, 사용 가능 이벤트 잔액만 회수, 쓰기 PIN·멱등성·감사 경계를 유지한다.
- [x] 2026-11-01~11-30 KST 테스트 코호트의 기존 자동 정회원 판정은 Consumer와 사업자 계정의 모든 매장에 적용되는 로컬 코드로 기록되었다. 이 파생 혜택은 유료 구독, 소비자 현금 지갑, 수동 grant 레코드를 변경하지 않는다.
- [x] 보존된 검증 기록: root TypeScript 검사 및 통합 테스트 통과(최종 152개 파일, 827 passed / 2 skipped), Admin/Merchant/Consumer 빌드 통과, Merchant 테스트 22개 파일 140 passed(필수 fixture 부재 테스트 하나 제외). Consumer 단독 검사는 환급 관련 타입 진단 4건과 3개 별도 suite 불일치가 남아 있으며 자동 멤버십 root 통합 검증과 구분한다.
- [ ] 과거 변경 상태는 로컬 미커밋이었고 production/staging DB 적용, API/서비스 재시작, 정적 배포, 외부 push는 하지 않았다. 이 작업의 현재 checkout도 원격이 설정되지 않았으며, 관련되지 않은 미커밋 변경이 다수 존재한다.

### 월별 이름만 입력 테스트 캠페인 — 사용자 확정 범위
- [x] 사용자는 Admin에서 전체 KST 시작일/종료일과 월별 가입 가능 일자를 제어하고, 그 기간 이름만 입력해 프로필 저장을 완료한 Consumer/Business 계정에 개별 체크 없이 이벤트 정회원 자격을 자동 부여하는 범위를 요청했다. 테스트 전용 경로에 한하며 정상 유료 가입·일반 인증 흐름은 유지하고, 휴대폰 인증·사업자등록증 업로드·국세청 진위 확인은 제외한다.
- [x] Consumer는 이벤트 정회원 자격만 부여하며 소비자 충전금/유료 구독 원장은 만들거나 변경하지 않는다. Business 계정은 계정 소유의 모든 매장에 캠페인 종료일까지 자동 이벤트 정회원으로 적용한다.
- [x] 사업자 이벤트 크레딧은 계정/캠페인당 KRW 100,000을 한 번만 지급한다. 사용자는 첫 매장 지갑에 지급하는 방식을 확정했다. 매장이 아직 없으면 첫 매장 생성 때까지 지급을 보류하고, 후속 월별 기간에는 자동 중복 지급하지 않으며 그 이후 추가 지급은 Admin 수동 작업이다. 원천은 이벤트 크레딧이며 PG/paid 잔액과 분리한다.
- [x] 테스트 쿠폰은 이벤트 테스트 참여자에게만 노출하고 Consumer claim과 Merchant PIN redeem은 동일한 서버 소유 쿠폰 레코드를 사용하도록 계획한다. 일반 사용자 공개 및 테스트 redemption으로 인한 실제 현금 payout/settlement는 금지하고, 검증되지 않은 경로는 fail-closed한다.
- [x] Pure helper `shared/event-test-campaign-policy.ts`와 단위 테스트가 로컬에 추가되었다. KST 날짜 경계, 월별/자정 넘어가는 구간, 월말·윤년 처리, 잘못된 설정 fail-closed, 캠페인/계정 단위 idempotency key를 다루며 7/7 테스트, Prettier 및 root TypeScript 검사 통과를 확인했다.
- [ ] 아직 Admin 캠페인 CRUD/UI, 이름-only Consumer/Merchant session/enrollment, 자동 첫 매장 크레딧 트랜잭션, DB migration, 테스트 쿠폰 생성·노출·claim·PIN redeem 연결은 구현되지 않았다. helper만으로 앱 기능이 활성화된 것은 아니다.

### 운영 접근·배포 현황과 승인
- [x] 읽기 전용 확인만 수행했다. `km-deploy`의 확인된 sudo 쓰기 허용은 staging Admin/Consumer 도구에 한정되며 production DB schema 쓰기 또는 production release 실행 권한은 없다. production DB 스키마를 읽지 않았고, 운영 데이터/API mutation, 서비스 재시작, DB 적용은 하지 않았다.
- [x] 운영 Consumer/Merchant/Admin 정적 자산의 당시 활성 경로와 공개 JS 해시를 읽기 전용으로 점검했다. 번들 marker 검색은 보조 증거이며 정본 소스 코드 확인을 대체하지 않는다.
- [x] 2026-11-20 14:26 KST 사용자가 이 테스트 캠페인에 한해 운영 Consumer/Merchant/Admin API, DB schema 및 관련 배포로 프로젝트 경계를 넓히는 데 동의했다. 이는 사용자 권한 승인이며, 현재 checkout에 원격 저장소/정본 소스가 없고 production 전용 rollback 배포 권한 및 읽기 전용 schema 접근도 없다는 기술 차단을 해소하지 않는다.
- [ ] canonical repository/main, production schema를 읽는 전용 경로, 최소 권한 production deployment identity와 Consumer/Merchant/shared API/Admin rollback-capable release switcher가 확인되기 전에는 commit/push, SQL 적용, production deploy/restart를 실행하지 않는다. 비밀값을 채팅으로 요청하거나 기록하지 않는다.


## 파트너 영업 — 신청·승인·추천 코드/PIN/공유 URL (2026-11-21)
- [x] Admin 좌측 운영 메뉴에 독립 `파트너 영업` 추가, `/partner-sales` 라우트/manifest 등록, 다크 Zinc-900·오렌지 시그니처 화면 구현.
- [x] Admin 목록에 소비자/사업자 탭, 시작·종료일, 검색, 상태 필터, 페이지네이션을 제공하고 목록 개인정보를 기본 마스킹한다.
- [x] Consumer 기존 신청 경로를 Admin 소유 파트너 원장에 연결하고, 인증 Merchant 앱에 신청 API 및 최소 신청 폼을 추가한다. Consumer production actor는 `resolveActorId`에서 인증 subject로 확정하고 Merchant는 protected context의 `ctx.user.openId`를 사용한다.
- [x] 승인 시 파트너 유형, 고유 referral code, 6자리 PIN AES-GCM 암호문, `https://tkb.ai.kr/?ref=...` 공유 URL을 저장한다. 기존 Consumer referral validator가 `ACTIVE` 코드만 인정하는 경로를 source-level로 확인했다.
- [x] 코드 재생성은 이전 연결 코드만 비활성화하고 기존 attribution row는 유지한다. 유입 지표는 `consumer_referral_attributions`에 귀속된 실제 가입 건수로 제한한다.
- [x] PIN 열람은 관리자 권한+매회 PIN 검증 후 서버에서만 복호화하고 원문은 현재 응답/화면에만 반환한다. 관리자 권한·PIN 키 누락 시 fail-closed 한다. 공유 URL 복사와 승인/거절/재발급/열람 감사 기록을 구현한다.
- [x] 기존 정산 안내 기준을 명시하되 실제 수수료 지급·쿠폰 발행은 이번 범위에 포함하지 않았다.
- [x] root/shared Drizzle 스키마 및 `ops/local-migrations/20261121_partner_sales.sql`을 추가했다. SQL 적용·운영/스테이징 접근·API/정적 배포·3102/Nginx 변경·commit/push는 하지 않았다.
- [x] 기존 미커밋 변경을 보존하고, 기능 비활성 상태에서 DB 접근이 차단되는 테스트, 암호화 연락처 저장·중복 신청 멱등성 테스트, PIN·마스킹 테스트, root TypeScript check, Admin/Consumer/Merchant local builds, `git diff --check`를 실행했다.

### 검증 및 남은 활성화 조건
- Root `pnpm check` 통과. 파트너 보안·서비스 focused tests 2개 파일 / 7개 테스트 통과. Root Admin, Consumer, Merchant `pnpm build` 통과(기존 Vite 큰 chunk/config-script 경고만 있음).
- Merchant 및 Consumer 패키지 전체 `tsc --noEmit`은 이번 파트너 구현 대상 파일과 무관한 타입 오류로 실패한다. Merchant는 `server/mock/central-store.ts`의 item type 오류 등, Consumer는 `client/src/lib/trpc.ts`의 `_def` contract 오류와 `Home.tsx`의 implicit-any 오류가 남아 있다. 신규 partner-sales 파일은 해당 오류 목록에 없다.
- Migration SQL은 검토용으로만 준비했고 실행하지 않았다. `PARTNER_SALES_ENABLED`, 암호화 키, 관리자 PIN hash를 설정하지 않았으며 DB/API/Preview browser flow와 Consumer–Merchant–Admin 종단 간 동일 레코드 흐름은 미검증이다. 배포·commit/push는 하지 않았다.

### 파트너 영업 — 2026-11-21 전체 회귀검증 보충 기록
- 최신 집중 재검증: root Admin/API 영역 3개 테스트 파일·11개 테스트와 Consumer 영역 5개 테스트 파일·17개 테스트가 모두 통과했다(합계 8개 파일·28개 테스트). `pnpm check`(root TypeScript)와 `git diff --check`도 통과했다.
- Consumer 전체 테스트 로그(2026-11-20 실행): 117개 테스트 파일 중 114개 통과, 3개 실패 파일; 606 passed / 3 failed / 1 skipped. 실패 원인: `consumer/client/src/lib/consumer-favorites.test.ts`는 참조 대상 `deploy/mariadb/migrations/0010_consumer_store_coupon_favorites.sql`이 없어 suite 초기 로딩에서 `ENOENT`; `consumer/client/src/lib/consumer-guest-browse.test.ts`는 현재 온보딩 소스와 달라진 staging query 옵션 및 JSX 문자열을 고정 기대하는 assertion 2건 실패; `consumer/server/marketplace-location.test.ts`는 제거돼야 한다고 기대한 `consumer/drizzle/meta/0014_snapshot.json`이 존재하여 assertion 1건 실패. 모두 파트너 영업 변경 경로 밖이며 이번 작업에서는 수정하지 않았다.
- Merchant 전체 테스트(2026-11-20 실행): 22개 테스트 파일/140개 테스트 통과, 별도 1개 suite는 존재하지 않는 `deploy/mariadb/migrations/0009_business_registration_hash.sql` 파일을 읽으려 하여 실패했다. migration fixture/원본 파일 부재로 분류했으며 범위 밖이라 수정하지 않았다.
- 패키지 단독 타입검사에서 확인된 기존 오류는 Merchant `server/mock/central-store.ts` 등 32건, Consumer `client/src/lib/trpc.ts` 및 `client/src/Home.tsx` 4건이며 파트너 구현 파일에서 발생하지 않았다. Root `pnpm check`는 통과한다.
- 검증 제한: migration SQL은 검토용 상태로 미적용, 기능 플래그·암호화 키·관리자 PIN hash 미설정, DB/API 호출 및 앱 간 실데이터 종단 간 흐름 미실행. 운영/스테이징 변경·배포·commit/push는 수행하지 않았다. 브라우저 미리보기는 프로젝트 지침대로 `https://biz.tkb.ai.kr/`에 유지했다.


### Consumer·Merchant 회귀 및 타입검사 후속 — 2026-11-21 08:06 KST
- [x] Consumer 외부 favorites SQL 및 Merchant business-registration-hash SQL 검사는 checkout에서 생성물(`deploy/`는 `.gitignore` 대상)이 없을 때만 각각 skip되고, 파일이 있을 때는 기존 assertion을 실행하도록 수정했다. 생성 SQL을 만들어내거나 DB에 적용하지 않았다.
- [x] Consumer guest-browse 검사의 이전 staging-auth 문자열/동작 기대를 현재 인증 게이트 구현과 일치시켰다. Marketplace location 검사는 오래된 map migration 경로·태그만 금지하도록 좁혀 실제 `0014` notification snapshot을 잘못 차단하지 않게 했다.
- [x] Consumer 타입 오류의 원인은 `Pick<CoreAppRouter, "consumerRefundRequests">` 타입에 존재하지 않는 `[_def]`를 인덱싱한 것이었다. 직접 `ConsumerRefundClientContract["consumerRefundRequests"]`를 참조하도록 수정해 refund namespace 추론과 Home UI의 implicit-any 연쇄 오류를 해결했다.
- [x] Merchant 타입 오류는 `merchant/tsconfig.json`의 `@shared/*` 별칭이 package-local 경로만 가리켜 root `shared/bridge-contracts.ts`를 찾지 못한 데서 발생했다. 해당 모듈에만 정확한 path 매핑을 추가하고 merchant-local wildcard를 보존해 32개 연쇄 진단을 해결했다.
- [x] Consumer 단독 `tsc --noEmit` 통과; 전체 suite 117개 파일, 615 passed / 2 skipped / 0 failed. 두 skip은 checkout에 없는 외부 배포 SQL 산출물 검사이며 실제 DDL 존재·적용을 뜻하지 않는다.
- [x] Merchant 단독 `tsc --noEmit` 통과; 전체 suite 23개 파일, 146 passed / 1 skipped / 0 failed. skip은 checkout에 없는 외부 SQL 산출물 검사다.
- [x] 루트 `pnpm check --pretty false`, `pnpm build`, `git diff --check` 모두 통과했다. 빌드에는 기존 `/api/platform/config.js` 번들 안내와 500 kB 초과 chunk 경고만 있었다.
- [ ] Merchant `businessRegistrationHash` 스키마 선언/unique index에 대응하는 `merchant/drizzle` migration은 여전히 없다(저널은 0003까지). 외부 SQL 생성물은 저장소에서 제외되어 확인되지 않았고, schema 적용 상태는 미확인이다. 관련 SQL 생성·적용, DB/API 접속은 하지 않았다.
- 기존 미커밋 작업을 보존했다. 현재 worktree에는 약 264개 변경/미추적 경로가 있으며 이번 작업에서 그 파일들을 정리·커밋하지 않았다. SQL 적용, DB/API 접속, 환경 설정, commit/push, 배포는 수행하지 않았다.


### 파트너 영업 — 로컬 Preview 시각 확인 및 최종 상태 (2026-11-21 08:27 KST)
- [x] 오른쪽 Preview에서 로컬 전용 `km-preview-only` 세션으로 `/partner-sales`에 로그인해 화면을 확인했다. Zinc-900·오렌지 스타일, 좌측 `파트너 영업` 메뉴, 소비자·사업자 탭, 검색/상태/유형/시작일/종료일 필터, 발급 항목 안내 및 빈 목록 상태가 렌더링되었다. 두 탭을 각각 전환해 소비자/사업자 제목과 빈 상태가 바뀌는 것을 확인했다.
- [x] `조회`를 눌렀을 때 `조회는 실행되지 않았습니다. KM 파트너 자료원이 연결된 뒤 사용할 수 있습니다.` 안내가 표시되었다. 이 화면은 실제 조회·승인·반려·코드 재발급·PIN 열람·정산·쿠폰 발행을 하지 않는다. 실제 데이터/파트너 발급 API 연결은 미완료다.
- [x] 보존된 로컬 검사 결과: `pnpm check` 통과, Admin·로컬 Preview 플래그 포함 `pnpm build` 통과, 관련 4개 테스트 파일 21/21 통과, route manifest 및 `git diff --check` 통과. 오늘 수정 범위의 `git diff --check`도 재확인했다.
- [ ] 운영 KM의 `/partner-sales`는 이전 읽기 전용 확인 당시 404이며 이번 작업으로 변경하지 않았다. 이 결과는 로컬 소스/Preview 확인에만 해당한다. 운영·스테이징 API/DB, 3102, 정적 배포, 환경설정, commit/push는 수행하지 않았다.
- 로컬 Preview dev-command는 포트 3000에서 실행 중으로 유지했다. Preview 인증용 임시 스크립트와 비밀번호 파일은 로컬 전용이며 각각 0700/0600 권한으로 남겨 Preview 재시작을 가능하게 했다. 값은 기록·공유하지 않았다.


## 파트너 영업 — KM 내부 승인·발급 동작 연결 (2026-11-21)
### Outcome 1 — 소비자·사업자 신청 승인/반려 및 3종 발급
- [x] `/partner-sales`의 소비자·사업자 탭 각각에서 신청 상태를 조회하고 대기 신청을 승인 또는 사유와 함께 반려한다. 승인 시 중복 방지 고유 추천 코드, 6자리 파트너 PIN, 코드가 포함된 구독자 공유 URL을 생성하고 저장한다.
- [x] 추천 코드는 재발급할 수 있어야 하며, 이전 코드는 비활성화하고 기존 유입 귀속 기록은 보존한다. 기존 일반/성인 수수료 20%·정산 시 3.3% 공제 안내와 학생 추천 쿠폰 보상 기준을 유지하고 파트너 유형을 표시/관리한다.
- [x] 공유 URL은 원클릭 복사와 성공/실패 피드백을 제공한다. 파트너 PIN은 기본 마스킹하고 서버 검증된 관리자 PIN 확인 뒤 현재 화면에서만 표시한다. 목록 응답에는 PIN 원문·암호문 및 불필요한 PII를 반환하지 않는다.
### Outcome 2 — KM 내부 API 경계와 로컬-only 검증
- [x] 기존 파트너 원장/트랜잭션·암호화·감사 로직을 재사용하고, KM 내부 API에는 검토된 파트너 조회 및 승인·반려·유형 변경·코드 재발급·PIN 열람 절차만 추가한다. 조회는 GET, 변경은 same-origin POST와 기존 서버측 KM Admin PIN 검증을 요구하며 정확한 경로 allowlist 밖 요청은 계속 거부한다.
- [x] 코드·타입 체크·집중 테스트·빌드만 수행한다. 운영/스테이징 API 요청, DB 조회/변경, migration/SQL/env 적용, 3102 프로세스 재시작, 운영 배포, commit/push는 하지 않았다. 로컬 Preview의 static auth 서버는 API를 제공하지 않으므로, 그곳에서 실데이터 발급이 완료됐다고 주장하지 않는다.
- [x] `pnpm check`, 로컬 전용 미리보기 플래그를 켜고 운영 API·Admin 및 staging 빌드 플래그를 끈 `pnpm build`, 관련 파트너/KM internal 집중 테스트 22개, `git diff --check`를 통과했다. `/manus-routes.json`에 `/partner-sales`가 있으며 Preview 화면은 실제 파트너 API를 사용할 수 없을 때 샘플 데이터 없이 자료원 오류 상태를 표시한다.
- [ ] 전체 `pnpm test`는 158개 파일 중 157개 통과(854 passed, 2 skipped)했으나 범위 밖 `server/mock/partner-store-expiry.test.ts`의 1건이 `CentralMockStore.createCoupon`에서 정기구독/멤버십 조건 불충족 오류로 재현 실패했다. 파트너 영업 변경 경로가 아니므로 수정하지 않았다.
- [ ] 3102 내부 API 실기동·실 DB/마이그레이션·환경 설정·기능 플래그·암호화 키 검증 및 운영·스테이징 종단 간 시험은 미실행이다. 로컬 Preview는 전용 정적 인증만 제공하며 `/api/*`를 404 처리한다.
### 사전 조사 상태 (구현 전)
- 일반 Admin `partnerSalesAdminRouter`에는 승인 시 고유 코드·암호화 PIN·공유 URL 생성, 반려, 코드 재발급, 유형 변경, 관리자 PIN 확인 후 PIN 열람, 감사 이력이 이미 있다. KM internal router/allowlist에는 이 절차가 없다.
- KM internal API는 `adminProcedure` 조회와 `kmAdminInternalWriteProcedure` 변경 경계를 사용하고 변경 시 `verifyKMAdminWritePin` helper를 호출한다. 로컬 Preview 포트 3000은 정적·로컬 인증만 제공하고 `/api/*`를 404 처리한다. 파트너 스키마 migration/환경 설정은 검토용이며 적용되지 않았다.


## 2026-11-21 — KM Admin actor session, compatibility and rollback outcomes
### Outcome 1 — Own-login RS256 actor session and partner audit principal
- [x] 외부 Google OAuth 제공자/콘솔을 만들지 않는다. 기존 KM Admin 자체 아이디·scrypt 비밀번호 검증을 유지하고, 로그인 성공 시 설정된 관리자 openId를 DB에서 재조회해 `role=admin`일 때만 3102 actor 세션을 발급한다.
- [x] `km_admin_actor_session`은 내부 RS256 키로 서명하며 `iss`, `aud`, 관리자 `sub`, 발급/만료 시각, 16–128자 `jti`를 검증하고 5분을 초과하지 않는다. 개인키는 서버 전용이고 내부 JWKS는 공개키만 반환한다.
- [x] 세션 쿠키는 same-origin 로그인 후 `HttpOnly`, `Secure`, host-only, `Path=/`, 최대 300초다. production same-origin 속성을 적용하고, cross-site WebDev Preview 쿠키가 실제 지원되는 경우 `SameSite=None; Secure`를 사용한다.
- [x] 파트너 쓰기마다 서버 검증 개별 관리자 principal과 기존 4자리 KM Admin PIN을 모두 요구한다. 모든 파트너 감사 actor는 검증된 DB 관리자 openId이며 클라이언트 입력/공유 public-read-only principal로 대체하지 않는다.
- [x] 잘못된 자격 증명, DB role 부재/변경, 잘못된 서명·kid·issuer·audience·만료·jti, host/origin 위조, actor 누락, 잘못된 PIN은 거부한다. 기존 staging `km_admin_session`과 다른 Admin PIN 경계는 의도치 않게 바꾸지 않는다.
### Outcome 2 — v7 대 28-route 후보 격리 차등 검증
- [ ] 정확히 보관된 v7 기준 번들 및 실제 실행 후보를 격리해 기존 22개 라우트의 이름·method·입출력·오류·권한·부수효과와 partner 전용 6개 라우트만 추가된 상태를 대조한다.
- [ ] `grantCredit`/`recoverCredit`의 단일 `business_wallet_balances.availableBalance`, 기존 4자리 PIN, `requestId` 멱등성, 회수 초과 거부 및 동시 회수 원자성을 회귀 검증하고 계약을 변경하지 않는다.
- [ ] 재빌드 가능한 v7 source가 없거나 실제 mount/route set이 22/28과 다르거나 모든 계약을 실행 입증하지 못하면 성공으로 표시하지 않고 차단/미검증으로 기록한다.

### Outcome 3 — 격리 MariaDB schema 복원 및 release rollback rehearsal
- [ ] 고객 데이터가 포함된 production dump를 복사하지 않고 provenance가 확인되는 schema-only 자료만 사용해 격리 MariaDB에서 실제 88-table schema 복원 여부를 확인한다. 신뢰 가능한 88-table 자료가 없으면 리허설은 미완료로 유지하며 임의 schema를 88개로 만들어 완료라고 보고하지 않는다.
- [ ] 외부/production 대상 경로를 건드리지 않는 격리 fixture에서 release switcher의 이전 버전 활성화 및 rollback을 실제 수행하고, 이전 활성 포인터/해시가 복구되는지 기록한다. production 전용 hard-coded switcher를 sandbox에서 직접 실행하지 않는다.

### Outcome 4 — 운영 반영 직전 체크리스트 및 작업 경계
- [x] actor/JWKS/개인 관리자 audit, 기존 PIN, 실제 22+6 mount, credit 잔액·멱등성·동시성 회귀, 신뢰 가능한 schema/restore, backup/rollback, Admin 화면·asset 회귀, 환경·호스트 분리 및 승인 범위를 별도 체크리스트로 정리한다.
- [x] 이번 단계에서 production/staging DB·DDL·데이터·환경변수·파일·릴리스·서비스, Consumer/Merchant 로그인 제공자, 외부 Google OAuth, commit/push는 변경하지 않는다. 기존 미커밋/사용자 변경 파일은 보존한다.
### Initial evidence status
- [ ] v7 source/build provenance, 22/28 actual mounted route equality, full 88-table trusted schema restore, and production switcher compatibility are not presumed from filenames, strings, prior unit tests, or fixture-only results.

### 2026-11-21 최종 격리 검증 상태
- [x] 자체 로그인 기반 actor 구현의 격리 검증: 기존 로그인·테스트 전용 자격 증명으로 임시 HTTP 서버에서 로그인 → HttpOnly actor 쿠키/JWKS → actor 보호 쓰기 → 기존 PIN 확인 → 서버 검증 actor 전달을 확인했다. actor/JWKS/내부 인증/경계/잔액 스키마/파트너 서비스 6개 파일, 27개 테스트가 통과했다. 테스트 서비스 및 DB 경계는 mock이며 실제 감사 DB 행은 만들지 않았다.
- [x] symlink 없는 임시 소스 복사본에서 frozen lockfile/offline 설치, `pnpm check`, `pnpm build`를 통과했다. 빌드의 non-module platform-config 안내와 500KB 초과 JS chunk 경고는 비치명적이다. 산출물은 격리 임시 경로에서만 만들고 저장소로 복사하지 않았다.
- [x] 기존 rollback 스위처의 실제 `rollback()` 함수를 폐기 가능한 임시 fixture 경로에 적용해 이전 unit 파일 SHA-256 복원을 확인했다. systemd/health 호출은 stub 처리했으므로 실제 서비스·활성 release 전환 rehearsal로 인정하지 않는다.
- [ ] v7 기준 소스가 없고 라우트 문자열의 22/28 주장과 실제 mount 분석의 18/24 결과가 불일치한다. 기존 22개 라우트의 실행 차등, `grantCredit`/`recoverCredit`의 PIN·`requestId`·동시 회수 원자성은 입증되지 않아 운영 호환 게이트가 열리지 않았다.
- [ ] provenance가 검증된 88-table schema-only 자료가 없어 격리 MariaDB 복원은 수행하지 않았다. 92-table 선언 합집합이나 54/62-table migration 산출물로 복원을 대신하지 않는다.
- [x] 작업 범위는 로컬 소스 검토·검증 및 문서화에 한정했다. production/staging DB·파일·환경변수·릴리스·서비스, 신청 데이터, 외부 OAuth, commit/push는 변경하지 않았다. 기존 `/events` 기본 미리보기는 유지했다.
- [!] 격리 설치 첫 시도에서 `node_modules` symlink가 복사본에 포함되어 pnpm이 `/home/ubuntu/tkb-production-audit/source-v3/node_modules` 공유 로컬 의존성 트리를 재생성/연결했다. 원래 symlink 자체는 유지됐고 소스·서비스·DB·릴리스는 변경되지 않았으나, 이 의존성 트리가 이전에 정확히 어떤 상태였는지는 보존된 snapshot이 없어 확인할 수 없다. 발견 후에는 해당 경로를 더 수정하지 않았으며, 이후 검증은 모든 `node_modules` 경로를 제외한 임시 복사본에서 재실행했다.


## 2026-11-21 final isolated-gate update
- [x] 지정 운영 백업에서 `CREATE TABLE`만 추출해 고객 데이터 없이 임시 로컬 MariaDB 기준 스키마 88개 테이블을 복원했다. 파트너 DDL을 후보 스키마에만 적용해 90개 테이블, `partner_sales_applications`, `partner_sales_audit_events`, `consumer_referral_codes.partnerSalesPublicId` 및 인덱스를 확인했다. 두 임시 스키마와 이번 추출/빌드 산출물은 삭제했고 `partner_sales_local`은 변경하지 않았다.
- [ ] v7과 현재 후보의 실제 병렬 실행/차등 검증은 미완료다. v7 번들 route boundary는 13 read + 9 write = 22개로, 기존 “18개” 기록과 다르다. 후보 source boundary는 15 read + 16 write = 31개이며 `grantCredit`/`recoverCredit`가 빠져 있다. 단일 `availableBalance`, PIN, `requestId` 멱등성 및 동시 회수 원자성은 검증하지 못했다.
- [ ] 공유 `source-v3/node_modules` typecheck/build는 실패했다: 여러 패키지 링크가 제거된 `/tmp/km-admin-isolated-build-UVN8yn/...`를 가리켜 `tsc`와 Vite를 로드하지 못했다. 공유 트리는 수정하지 않았다. 현재 dist는 오래된 산출물이며 actor 세션 변경을 포함하지 않는다.
- [x] 기존 loopback 3102 listener와 `partner_sales_local`을 보존했고 운영/스테이징 리소스는 변경하지 않았다. `/events`를 기본 미리보기로 유지했다.
- Next gate: 유효한 격리 의존성 상태 확보, v7/candidate procedure mount count 합의, generic credit route 호환 구현 또는 명시적 버전 분리, 실제 격리 차등 테스트. 이 게이트 전에는 운영/스테이징 DB/API/env/release 변경 금지.


## 파트너 추천 PIN·모집 귀속 및 정산 집계 — 격리 구현 (2026-11-22)

### Outcome 1 — 추천 PIN과 신규 가입 귀속
- [ ] 기존 6자리 파트너 열람 PIN과 별도로 A–Z/0–9 조합의 고유 4자리 추천 PIN을 발급한다. 전체 파트너 간 중복을 차단하고 재발급 시 새 코드로 교체해 기존 코드를 무효화한다.
- [ ] Consumer 가입과 Merchant 전화 가입/계정 생성에서 공유 URL `?ref=` 또는 추천 PIN을 검증해 파트너에 귀속한다. 서버에서 검증한 로그인 주체/신규 계정에만 연결하고 클라이언트 사용자·계정 ID를 인가 근거로 사용하지 않는다.

### Outcome 2 — KST 모집/유료구독 수당 집계 및 화면
- [ ] 파트너 상세에서 KST 기준 일별·월별·년별 총 모집 가입 인원, 확정 유료 구독 결제 전환 건수와 수당을 제공한다.
- [ ] 일반·성인·사업자 파트너 수당은 실제 확정된 10,000원 월 구독 결제의 20%, 정산 공제는 수당의 3.3%로 계산한다. 학생 파트너는 월 모집 3/5/10명 기준 5,000/10,000/50,000원 보상 구간과 연간 최대 500,000원 대상 집계를 표시하고 관리자 확정 전 지급 완료로 표시하지 않는다.
- [ ] KM Admin 파트너 영업/정산 화면과 Consumer 앱 파트너 정산 화면을 서버 소유 집계 API에 연결한다. 본인은 본인 정산만 조회하고 관리자 세부 조회는 Admin 권한을 요구한다.
- [ ] provider 결제 성공 ledger가 확인되지 않은 앱 유형은 유료결제/수당을 추정하지 않고 명확한 미연동 상태로 표시한다. Preview/mock 데이터 및 단순 구독 상태를 실제 지급 근거로 사용하지 않는다.

### Outcome 3 — 검증과 운영 경계
- [ ] 단위/DB-free 통합 검증에서 PIN 고유성·재발급 무효화, URL/PIN 귀속, 인증주체/타 계정 차단, 중복 재시도, KST 경계, 확정 결제만 계산, 세금/학생 보상 산식을 검증한다.
- [ ] 격리 테스트는 신규 격리 자원/DB-free harness만 사용하며 운영 DB 데이터, KM Admin PIN 설정, 3000/3001/3007 프로세스/서비스를 변경하지 않는다. 외부 push/commit/deploy는 하지 않는다.
- [ ] 실제 운영 반영 상태는 읽기 전용으로만 확인하고 소스/격리 빌드/운영 증거를 분리해 보고한다.


### 현재 세션 상태 — 부분 구현만 완료, 전체 기능 미완료 (2026-11-22)
`shared/partner-referral-settlement.ts`에는 PIN 형식/무작위 생성/HMAC fingerprint/constant-time 비교, KST 기간 구간, 확정 결제 기반 수당 순수 계산 및 학생 월 보상·연간 상한 검증을 추가했고 이에 대한 Vitest 테스트를 작성했다. DB schema/API/UI 귀속 및 정산 연결, DB unique PIN constraint, Merchant 가입 referral payload 저장, Admin/Consumer 화면 연결은 아직 구현되지 않았으며 위 Outcome 항목은 미완료로 유지한다. Merchant 구독 현 모델에는 `lastPaidAt` 요약만 있고 실제 provider-confirmed 반복 구독 결제 transaction writer/원장이 확인되지 않았으므로 해당 금액·전환 집계는 fail-closed해야 한다. 저장소 `node_modules`와 `vitest` 경로가 기존 다른 작업 트리/삭제된 임시 경로를 가리켜 `vitest` 시작이 실패했다. 해당 의존성 링크를 수정하지 않았고 전체 check/build도 수행하지 않았다. 단, Node 내장 타입 stripping으로 순수 정책 assertion은 통과했다.


### 재개 확인 — 2026-11-22 21:46 KST
- [x] `drizzle/schema.ts`에 신규 가입 PIN fingerprint unique key와 계정당 1회 Merchant referral attribution table binding을 추가했고, `ops/local-migrations/20261122_partner_referral_signup.sql`에 적용 금지 검토 DDL을 작성했다. Migration은 실행하지 않았다.
- [ ] 이 schema scaffold만으로 가입/발급/조회 기능은 동작하지 않는다. PIN issuance/resolution, Consumer onboarding persistence, Admin/Consumer settlement API/UI wiring과 관련 tests는 아직 미완료다.
- [ ] Read-only Merchant trace에서 활성 `MerchantPhoneIdentityGate`는 shared `phoneIdentity.complete`만 호출하고, 이는 verified identity/session만 저장하며 business account를 생성하지 않는다. 별도 `auth.phoneSignup.verify`는 계정/owner 생성 트랜잭션을 포함하지만 현재 UI와 API proxy에 연결되지 않았다. 따라서 기존 인증을 우회하거나 account가 이미 생성된 뒤 추천 귀속을 붙이는 변경은 하지 않았다.
- [ ] 안전한 Merchant implementation을 위해서는 활성 Merchant UI에서 사용할 실제 신규 business-account provisioning API/화면을 정의하고, 해당 서버 transaction에서만 verified user의 신규 계정과 추천 귀속을 원자적으로 생성해야 한다. 기존 계정·기존 귀속은 재할당하지 않는다.
- [ ] 현재 `node_modules`는 `/home/ubuntu/tkb-staging-policy-work/node_modules`를 가리키는 symlink다. 이 공유 의존성 경로는 변경하지 않았고 Vitest/typecheck/build는 아직 실행하지 않았다.
- [x] 우측 브라우저는 공식 `https://km.tkb.ai.kr/events` 대시보드에 유지했다. 운영 DB/API/env/release/service, KM Admin PIN, external push/commit/deploy를 변경하지 않았다.


## 2026-11-23 — PortOne + NHN KCP local integration

### Outcome 1 — Consumer and Merchant payment ledger
- [ ] 소비자 월 10,000원 멤버십과 사업자 충전금·월 구독 결제를 PortOne V2 + NHN KCP 단일 PG 경로로 연결한다. Consumer 성공 주문은 `membership_orders`, Merchant 충전·구독 거래는 `business_payment_transactions`에 서버에서 기록한다.
- [ ] 남은 Danal 결제 코드를 제거하거나 legacy 상태를 production에서 차단하고, Merchant staging-only 충전 제한을 운영 호환 결제 시작·서버 검증·웹훅 구조로 정비한다.
- [ ] 운영 core router에는 결제 시작·서버 검증·웹훅 절차를 명시적으로 등록한다. 구독과 지갑 권한은 서버가 조회한 PortOne 결제의 실제 상태와 금액이 server-owned order와 일치할 때만 반영한다.
- [ ] PortOne webhook 서명을 raw body 기준으로 검증하고 duplicate/retry 이벤트를 idempotent하게 처리한다. KCP 빌링키 기반 반복결제는 server-owned cycle/order로 처리하며 Danal billing key를 PortOne key로 취급하지 않는다.

### Outcome 2 — Production hard stop for legacy verification/payment bypasses
- [ ] Consumer/Merchant 구형 payment adapter, mock/test fallback, 공개 테스트 결제 승인 경로와 클라이언트 고정 인증 코드는 `NODE_ENV=production`에서 실행·호출될 수 없게 서버 라우터/서비스 경계에서 fail closed로 차단한다.
- [ ] production에서 설정 누락·오타·fallback 플래그가 legacy/test 성공 경로를 다시 열지 않아야 한다. Merchant phone-signup test flow는 `NODE_ENV=production` 자체만으로도 거부한다.

### Outcome 3 — KM Admin source-backed sales and identity audit
- [ ] KM Admin 내부 API에서 Consumer live/SUCCEEDED 멤버십 매출, Merchant 성공 충전·구독 원장, 파트너 정산 원천, 휴대폰 본인인증 성공·실패 이벤트를 read-only로 조회할 수 있게 exact GET allowlist를 연결한다.
- [ ] 원장별 금액·상태·환경·시각·출처를 보존한다. 미연결 source, 부분 조회, 환불/지급 미구현 및 실패 인증 데이터 부재는 0이나 mock 값으로 대체하지 않는다. identity/payment secret, raw token, full phone/CI/DI, billing key는 Admin DTO에 포함하지 않는다.

### Outcome 4 — Shared environment key contract and isolated checks
- [ ] Consumer·Merchant·API가 공통 참조하는 PortOne + NHN KCP 실운영 환경변수 키 이름 목록을 값 없이 정리한다. API secret과 webhook secret은 server-only이고 Store ID/channel key만 검증된 공개 설정으로 제공한다.
- [ ] 수정 코드의 `tsc --noEmit`, 관련 Vitest 회귀 테스트와 격리 빌드를 수행하고 기존 사용자 변경 및 pre-existing 실패를 구분한다.
- [ ] 실제 provider 호출/결제, staging/production API·DB/서비스 접속·변경, 기존 KM Admin PIN, DB migration 적용, 외부 Git/push, commit 및 deployment는 수행하지 않는다.


## Merchant wallet PortOne checkout UI — local-only follow-up (2026-11-24)

### Outcome — authenticated, server-verified Merchant top-up and monthly subscription checkout
- [ ] Replace the live Merchant wallet's preview-only top-up action with the existing `business.payments` API flow. Use the authenticated server session and server-enforced account/store ownership; the client must not provide a user ID or authorize a different account/store.
- [ ] Load the canonical checkout configuration, supported methods, wallet source balances, and recent top-up history. Offer only `CARD`, `TRANSFER`, or `MOBILE` when returned as supported; enforce the server's 50,000 KRW minimum and 999,999,999 KRW maximum for top-ups.
- [ ] Create each checkout through `startTopup` or `startSubscription`; pass PortOne the exact server-returned payment ID, store ID, channel key, order name, and amount. Treat the browser result only as a signal and call the server confirmation/reconciliation procedure before displaying a successful payment or refreshing paid balances.
- [ ] Preserve unresolved `pending`/`unknown` orders for explicit status reconciliation and prevent duplicate checkout attempts while a result is unresolved. Show recent top-up status without exposing private credentials or relying on browser-provided payment status.
- [ ] Merchant monthly subscription checkout is one month at a time and submits `autoRenewConsent: false`; do not store a billing key, run recurring charges, or automatically retry a timeout/unknown payment. Clearly disclose that automatic renewal and safe retry of a failed same-cycle subscription are not implemented.
- [ ] Do not change Consumer or Merchant phone-authentication/identity flows, inspect environment secret values, contact or mutate any DB/API/service, execute a payment, commit/push, or deploy. Validate only local source/build/tests and preserve unrelated worktree edits.


### Local verification update — 2026-11-24
- [x] Enforced `approvedStoreLimit` during Merchant store creation inside an account-row-locked transaction, rechecked idempotent replay under that lock, and added boundary tests. This is source/unit-test evidence only; no DB-backed concurrency test was run.
- [x] Merchant top-ups now preserve `unknown` in history, block new server-side orders while the same store has a `pending`/`unknown` order under a store-row lock, and provide an explicit status-check action; UI policy tests cover the duplicate-order gate.
- [x] Registered and passed focused Admin routing and Merchant payment/capacity tests (18/18). Full Vitest: 173 files passed, 966 passed, 2 skipped. Root `tsc --noEmit` passed in an isolated source snapshot.
- [x] Isolated production builds passed for KM Admin static + Core/Admin API bundles, Merchant static + API bundle, and Consumer static + API bundle. Build artifacts were confined to `/tmp/tkb-admin-validation-20261124` and are not a release candidate.
- [ ] No authenticated Consumer↔Merchant↔Admin shared-record E2E or live provider test was run. No production/staging DB, API, or service was changed. Canonical Git remote is absent in this checkout, so commit/push and production release remain blocked and unperformed; verify the correct remote and approved release access before continuing.


## 2026-11-25 — 이벤트 관리 연도·혜택 관리 요청 (로컬 전용)

### Outcome 1 — 가입일 연도 선택
- [x] 이벤트 관리의 가입 시작일·종료일 연도 목록에서 1960~1990년대 등 과거 연도를 숨기고 2025년부터 현재 연도 및 필요한 미래 연도만 표시한다.

### Outcome 2 — 사업자 이벤트 충전금 및 정회원
- [ ] 사업자 관리에서 초기화 옆에 선택 사업자/매장 대상 이벤트 충전금 지급 UI를 제공하고 1~1,000,000원 정수 범위를 강제한다.
- [ ] PIN 확인, 서버 소유 대상 참조, 선택 매장의 사업자 소유권, audit 및 멱등성 검증을 유지하고 실제 결제 충전금과 이벤트 지급 잔액을 혼합하지 않는다.
- [ ] 이벤트 정회원 지정·회수 및 목록 상태를 확인된 server-owned grant 원장에 연결한다.

### Outcome 3 — 소비자 정회원
- [ ] 소비자 관리에는 이벤트 정회원 상태·기간 및 지정/회수만 제공한다. 소비자 충전금 지갑/지급 UI는 추가하지 않는다.
- [ ] 목록의 정회원 표시는 유료 구독을 이벤트 정회원으로 오인하지 않고, 원장/API 조회 실패는 미연동/조회 실패로 표시한다.

### Outcome 4 — 기간 캠페인 자동 적용
- [ ] 관리자 설정 가능한 시작일/종료일, 활성 상태, 사업자 이벤트 충전금액 및 자동 정회원 규칙을 서버 소유의 지속 저장 설정으로 관리한다.
- [ ] 가입 날짜 비교는 KST inclusive semantics를 사용하고, 동일 계정·캠페인 자동 적용은 트랜잭션 멱등성을 갖는다. 소비자는 정회원만 자동 적용하고 충전금은 지급하지 않는다.
- [ ] 기존 일반 유료 구독·PG 충전 원장, test-cohort entitlement 및 쿠폰·테넌트 인가 경계를 분리 보존한다.

### Local implementation status
- [x] `AdminDatePartsInput`에 선택적 연도 범위를 추가하고 이벤트 화면의 가입일 및 기간 날짜 선택기를 2025–2100년으로 설정했다. 현재+4년 상한은 제거했고 기본 연도 범위를 쓰는 다른 화면은 변경하지 않았다.
- [ ] 현재 테스트-cohort PIN 이벤트 mutation을 일반 회원 대상으로 확대하지 않았다. 운영 회원 대상의 exact procedure/permission 계약, 자동 캠페인 저장 테이블/API 및 가입 트랜잭션 연동이 추가로 필요하다.
- [ ] DB, API, 운영/스테이징 서비스, 환경변수, 관리자 PIN, 배포, 외부 Git/push는 변경하지 않았다.


## 이벤트 관리·자동 혜택 캠페인 — 2026-11-25 로컬 구현 범위

### Outcome L — 연도 선택 및 관리자 지정 지급
- [x] 가입 시작일·가입 종료일의 연도 선택기는 2025–2100년을 제공하며 현재+4년 상한은 없다. 2100년은 고정된 확장 상한이다.
- [ ] 사업자 관리에서 사업자 대상 이벤트 충전금을 최대 1,000,000원까지 지급하고, 이벤트 정회원 지정 및 현재 상태를 표시한다. 이벤트 지급액은 기존 유료 충전·PG 거래를 수정하지 않고 별도 `event` source 원장에 기록한다.
- [ ] 소비자 관리는 이벤트 정회원 지정·표시 중심으로 제공하고 소비자 이벤트 충전금 지급 UI를 만들지 않는다. 소비자 혜택은 이동 위치나 별도 저장 지역이 아니라 가입 기간 기준 전국 적용이다.

### Outcome M — 설정 가능한 자동 캠페인과 가입 적용
- [ ] 관리자는 캠페인 기간, 대상(Consumer/사업자), 이벤트 정회원 혜택, 사업자 이벤트 충전금(0–1,000,000원), 사업자 지역 대상(전국 또는 등록 매장 기준 시·도/시·군·구·군 prefix)을 설정·조회·수정한다. 기간 선택은 현재+4년에 제한하지 않고 2025–2100년 범위로 제공한다.
- [ ] Consumer eligibility는 서버가 보유한 계정 생성 시각을 KST 날짜로 판정하며 지역을 수집·저장하거나 타겟팅에 사용하지 않는다.
- [ ] 사업자 eligibility는 서버가 확인한 사업자 계정 생성일과 소유·행정코드 검증을 통과한 등록 매장 주소의 지역 코드를 사용한다. 클라이언트가 보낸 계정/매장/지역 값은 자격 판정의 근거가 아니다.
- [ ] 계정당 같은 캠페인 적용을 멱등·원자적으로 한 번만 처리하고, 자동 정회원·사업자 credit의 적용 결과를 별도 enrollment/audit로 남긴다. 기존 테스트 cohort 전용 절차를 일반 가입자에게 무단 재사용하지 않는다.
- [ ] 사업자 event credit 및 event membership은 기존 유료 구독·PG/paid wallet source와 분리하고, Consumer는 기존 유료 멤버십 원장을 변경하지 않는다. 기존 고정 100,000원 test-campaign 동작은 일반 캠페인 설정과 별도로 유지한다.

### Outcome N — 권한·검증·운영 경계
- [ ] 관리자 설정/수동 지급은 기존 KM Admin 세션·PIN 감사 규칙과 정확한 API allowlist를 따른다. 자동 적용은 관리자 PIN 검증 시각을 위조하지 않고 전용 campaign enrollment/audit를 사용한다.
- [ ] KST 경계·기간 inclusive 처리·행정코드·금액 상한·비대상/중복/동시 요청·유료 원장 불변성을 database-free 회귀 테스트로 확인하고 전체 TypeScript/집중 테스트/build를 실행한다.
- [x] 로컬 정책 함수와 KST/대상/지역/상한 Vitest cases를 추가했다. Node 내장 assertion 5개는 통과했으나 Vitest 실행은 symlink 대상에 패키지 entrypoint가 없어 실패했다.
- [x] Expand-only 후보 `drizzle/migrations/20261125_event_benefit_campaigns.sql`과 root shared Drizzle 선언을 추가했다. DB에 적용하지 않았다.
- [ ] Admin 설정·수동 지급 API/UI, Merchant/Consumer enrollment 조회/UI, atomic onboarding hooks, event-source 원장 writer 및 운영급 회귀 검증은 아직 구현되지 않았다.
- [ ] 운영/스테이징 DB·API/service/release 변경, 기존 PIN/비밀값 접근, 외부 Git/commit/push/deploy는 금지하며 이 작업에서는 수행하지 않는다.
