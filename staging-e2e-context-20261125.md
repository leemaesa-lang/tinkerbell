# Staging E2E context (2026-11-25 KST)

## Explicit boundaries
- Production DB `tinkerbell_production`, production services/domains, `/srv/tinkerbell/releases`, `/etc/nginx/sites-enabled/default`, and external Git/push are prohibited.
- User has explicitly expanded staging-only static deployment paths to `/srv/tinkerbell-staging-public/consumer-current`, `/srv/tinkerbell-staging-public/current/merchant`, and read/write use of `/etc/nginx/sites-available/tinkerbell-staging.conf` only. Existing allowed tree remains `/home/staging/tkb-staging`; staging DB `127.0.0.1:4306/tkb_staging`.

## Verified local static builds
- Consumer public root: `/tmp/tkb-stage-build-20261125T0959Z/consumer/dist/public`; JS `assets/index-Co0q25PS.js`, SHA-256 `88dc22ec6a478c8be9f07a60ed5606ffa4d1d320478606858927668c5b8ac064`.
- Merchant public root: `/tmp/tkb-stage-build-20261125T0959Z/merchant/dist/public`; JS `assets/index-BP9XKALj.js`, SHA-256 `4ea5e85969fd3edf56e1384d32c06cff2bc0e21074ae0d76beb95091c5985ff5`.
- Both `index.html` files reference those hashed JS assets. No production deploy or Git operation occurred.

## Remote staging routes/processes (read-only)
- `https://stage.tkb.ai.kr/` DNS resolves to `211.37.28.29`; normal TLS verified; title `팅커벨 · 동네 혜택과 모임`.
- `https://stage-biz.tkb.ai.kr/` resolves to same IP; normal TLS verified; title `팅커벨 사장님 - 소상공인 할인 쿠폰 관리`.
- Active `/etc/nginx/sites-enabled/tinkerbell-staging.conf` (read-only; realpath `/etc/nginx/sites-available/tinkerbell-staging.conf`) sets staging HTTPS static roots:
  - Consumer: `/srv/tinkerbell-staging-public/consumer-current`
  - Merchant: `/srv/tinkerbell-staging-public/current/merchant`
  - `/api` is proxied to `127.0.0.1:4001`.
- Consumer public static root is a root-owned symlink resolving to `/srv/tinkerbell-staging-public/consumer-releases/20261117T053233Z-consumer-fixed-price`, currently referencing `/assets/index-DDdsofUY.js`.
- Merchant public static root is a root-owned directory resolving to `/srv/tinkerbell-staging-public/releases/20261117T020740Z-consumer-student-partner-8d3e3bb/merchant`, currently referencing `/assets/index-SdT6pAl_.js`.
- Existing old public JS hashes did not match the verified local build hashes. Earlier hash observations: Consumer `859f590f3b27a5bcdc2e100831df957da62fcbba6338f6febc239f8d1b0badbc`; Merchant `c87153a78c37a6f4395e72f3fdc69392736f196fcd39580f335011c94c84a5e8`.
- `tkb-staging-consumer` PM2 app online, script `/home/staging/tkb-staging/node_modules/vite/bin/vite.js`, cwd `/home/staging/tkb-staging`, args `--config consumer/vite.config.ts --host 127.0.0.1 --port 3011 --strictPort`.
- `tkb-staging-merchant` PM2 app online, same Vite script/cwd, args `--config merchant/vite.config.ts --host 127.0.0.1 --port 3017 --strictPort`.
- Thus public static assets come from the separately configured staging roots; PM2 Vite loopback apps are not the HTTPS static roots.
- Static public roots have `root:www-data` ownership. Noninteractive sudo allowlist for `tkb_readonly` showed only staging-env ACL update, PM2 commands, and `/home/staging/tkb-staging/scripts/staging-api-release.sh`; no permission to write the public roots or update symlink. `sudo -u staging test -w` checks did not establish write access; `stat/getfacl` shows root-owned 0755 targets with no staging ACL. No change was made.
- `tkb-staging-api` currently online; staging release script status verified active release `20261125T114348Z-shared-api`, active entry hash `90c24b4c5729c0b6af471b221ef1ea68c0a64a2f3aec1f7271e4a07e45351201`, health OK.
- No static installer under staging tree for Merchant was found. Old Consumer installer under `/home/staging/tkb-staging/releases/20261111T151834Z-consumer-static` writes to `/srv/tinkerbell/releases` and edits `/etc/nginx/sites-enabled/default`; it was only read, never run.
- `tkb-staging-consumer.service` and `tkb-staging-merchant.service` are not systemd units; both are PM2 apps.

## Local auth implementation facts (source)
- `server/consumer-onboarding/staging-auth-policy.ts` currently hard-returns `false` for `isNoPhoneStagingAuthEnabled`.
- `server/consumer-onboarding/router.ts` already contains `phoneIdentity.enterStagingMode`, guarded by `isNoPhoneStagingAuthEnabled`, exact staging host/audience, `isStagingRuntimeReadyForHost`, mode matching, rate limits, user creation/lookup, and standard `issueConsumerSession` using signed SDK JWT/cookies.
- Allowed modes in `shared/staging-mode-policy.ts` are `consumer_minor` and `business_general`. Existing consumer UI `PhoneOnboardingGate.tsx` does not expose this flow (its test asserts it does not contain `enterStagingMode`).
- Merchant staging fixture route exists in `merchant/server/business/staging-fixtures.ts`, requires authenticated protectedProcedure, staging host/runtime marker, mode and test-fixture gates; it creates a zero-charge fixture account/store for the current user, not necessarily the specified existing user IDs.
- Current user requested no production payment/IDV and explicit staging test auth while retaining standard JWT/app audience/role checks and one-year sliding session.
- No endpoint/UI activation or environment change has been done yet.

## Last blocker/status
- User approved writing only the exact public staging static roots and staging Nginx config, but current owner/sudo permissions do not permit the tool account to write those root-owned locations. Need a narrowly scoped staging-only deploy permission or root-run deploy helper before the artifact copy/switch can occur.
- No staging database changes, API changes, frontend deployment, PM2 restarts, or E2E state mutations occurred after the latest approval. The browser remains on Consumer staging unauthenticated screen.

## Follow-up after user reaffirmed staging-only scope (2026-11-25 21:41 KST)
- User explicitly clarified: do not access production web domains even read-only; only use `https://stage.tkb.ai.kr/`, `https://stage-biz.tkb.ai.kr/`, `https://km-staging.tkb.ai.kr`, approved staging paths and `127.0.0.1:4306/tkb_staging`. Production domains/paths/DB/services/Git remain prohibited.
- Opened only `https://stage-biz.tkb.ai.kr/` in the sandbox browser. It is still on the old static build and shows the normal PortOne/NHN KCP phone-verification gate. No login or form action was taken.
- Read-only config values: `config/staging.env` has `NODE_ENV=staging`, `TINKERBELL_STAGING_DATABASE_NAME=tkb_staging`, `TINKERBELL_STAGING_AUTH_ENABLED=1`; the no-phone-auth and fixture flags are absent from inspected values. `config/api.env` has no matching flags.
- Read-only DB identity returned `tkb_staging / 4306 / ubuntu`. IDs 3, 58, and 8380 exist as role `user`, loginMethod `staging_mode_business_general`; each has one business account and one store. No PII/openIds were read or printed.
- `consumer_phone_identities` lacks `verificationExpiresAt` and `lastAuthenticatedAt`, and `merchant_phone_identities` is absent. Local migration `drizzle/migrations/20261125_app_scoped_phone_identity_leases.sql` adds Consumer/Business lease fields and creates the Merchant identity table. Staging migration state must be confirmed; any needed additive DDL requires a valid staging DB backup first. No DB writes occurred.
- Static pre-deploy backup: `/home/staging/tkb-staging/backups/static-predeploy-20261125T1233Z.tar.gz`, contains the dereferenced current staging Consumer static tree, Merchant static tree and staging vhost config. `gzip -t` passed; SHA-256 `d3643a5a725eeb939a7269abeae9c8bff765aba75c0edd6bdf60b3ebdc814b9a`; 237 entries; 23 MiB.
- Verified local frontend archive uploaded to staging incoming and extracted as candidate only to `/home/staging/tkb-staging/frontend-releases/20261125T1233Z`. Tar SHA-256 `bab76def77329f7dd2dc797eddfaf919679278a87064228c129585cb38e683ad`; Consumer JS `88dc22ec6a478c8be9f07a60ed5606ffa4d1d320478606858927668c5b8ac064`, reference `assets/index-Co0q25PS.js`; Merchant JS `4ea5e85969fd3edf56e1384d32c06cff2bc0e21074ae0d76beb95091c5985ff5`, reference `assets/index-BP9XKALj.js`. Public static roots are unchanged.
- Public `/srv` paths and `/etc/nginx/sites-available/tinkerbell-staging.conf` remain root-owned and unwritable to `tkb_readonly`; sudoers only grants a staging env ACL, PM2 as staging, and the API release helper. No static switch permission; no Nginx reload, public switch or PM2 restart.
- API release status: `20261125T114348Z-shared-api`, online/healthy, listener ownership verified; active entry hash `90c24b4c5729c0b6af471b221ef1ea68c0a64a2f3aec1f7271e4a07e45351201`.
- Read-only code review found no-phone auth hard-disabled; Consumer/Merchant UIs lack test-login controls. Before enablement, tie Merchant bypass to server-derived `business_general` mode, exact stage host, DB marker, test identity and store membership. Initialize and slide only unexpired one-year test identity leases and reissue standard audience-bound JWTs. Existing synthetic owners 3/58/8380 are candidates, but their identity lease/migration state needs checking. No local source files modified.
- One first extraction attempt failed due local heredoc expansion; corrected extraction succeeded. No public or active state changed.
