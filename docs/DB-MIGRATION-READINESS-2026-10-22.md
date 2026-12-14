# 데이터베이스 이관 준비 및 현행 원장 설계 — 2026-10-22

**상태:** 읽기 전용 조사 및 설계 제안. 실제 DB 연결·조회, migration 생성·적용, 데이터 이동·삭제, credential 변경, 배포는 수행하지 않았습니다.

## 요약

현재 sandbox에서 Phase 4 DB 이관을 실행할 수 있는 상태는 아닙니다. WebDev 설정은 `database=false`이며 현재 셸에서 `DATABASE_URL`, `DRIZZLE_DATABASE_URL`이 설정되지 않았습니다. 실제 DB owner, 접속 정보 존재 여부, 적용 migration ID, 데이터 수량과 백업·복구 가능성은 확인할 수 없습니다.

코드 후보 기준으로 Consumer와 Merchant 런타임은 MySQL/Drizzle 계열이지만, Consumer 안에는 별도 PostgreSQL 스키마와 migration 초안 및 이를 사용한다고 적힌 문서도 공존합니다. 또한 Consumer의 사용자 쿠폰 테이블과 Merchant claim 테이블이 이중으로 존재하고 월 제한 키도 서로 다릅니다. 따라서 migration SQL을 생성하거나 어느 DB에 적용하는 대신, 아래 원장 경계와 선결 조건을 문서화했습니다.

**권고:** 사업자 DB는 계정·매장·발행 쿠폰·claim·redemption 원장의 후보로 유지하되, 실제 연결 및 적용 상태 확인 전에는 운영 원장으로 확정하지 않습니다. Consumer 쿠폰 피드/쿠폰함은 현재 UI·DTO를 보존하는 server adapter/read projection으로 연결하고, 상용 claim·wallet 상태의 단일 authoritative source를 별도로 확정합니다. 대시보드는 원본 도메인 데이터를 직접 소유하지 않고 권한 검사를 거친 운영 API나 projection을 사용해야 합니다.

## 현재 확인된 환경과 스키마

| 영역 | 읽기 전용 확인 결과 | 의미 |
|---|---|---|
| WebDev 설정 | server 사용, managed database 비활성화, Preview endpoints 3000/3001/3002, secrets 선언 없음, `publishing.auto_publish=true` | 이 프로젝트에는 지금 사용할 managed DB가 설정되어 있지 않습니다. 이 보고서 작업은 push/checkpoint하지 않습니다. |
| Sandbox DB 변수 | `DATABASE_URL` 및 `DRIZZLE_DATABASE_URL` unset | 실제 연결·migration ledger 확인 불가. 이 결과는 현재 Sandbox shell의 상태이며 다른 외부 운영 환경에 DB가 없다는 증거는 아닙니다. |
| 통합 루트 | `drizzle/schema.ts`는 starter `users` 테이블 중심이고 migration journal에는 `0000_initial_users`만 기록됨 | root는 Consumer/Merchant의 영속 쿠폰 원장이 아닙니다. |
| Consumer MySQL 후보 | `consumer/drizzle.config.ts`는 `dialect: mysql`, 서버 DB connector는 `drizzle-orm/mysql2`; MySQL journal에 `0000`–`0010` 파일 기록 | Consumer 실행 코드가 사용하는 MySQL 경로가 확인됩니다. 파일/journal에 기록됐다는 사실은 어떤 외부 DB에 이미 적용됐음을 증명하지 않습니다. |
| Consumer PostgreSQL 초안 | `consumer/shared/db-schema.ts`는 `pg-core`; `consumer/drizzle/migrations/0001_consumer_shared_contract.sql`은 `CREATE TYPE`, `timestamptz`, `jsonb` 문법을 사용하며 `consumer/docs/integration-contract.md`는 PostgreSQL runner를 지시 | MySQL 런타임 schema와 다른 두 번째 dialect 경로가 남아 있습니다. 어느 쪽이 유효한 운영 계약인지 결정되기 전에는 이 PostgreSQL 파일을 MySQL 경로에 적용하면 안 됩니다. |
| Consumer 저장 선택 | `consumer/server/consumer-api.ts`의 `getRepository()`는 DB가 없으면 development in-memory repository를 선택 | DB 미연결 Preview의 결과를 영속 데이터나 실시간 앱 간 연동 증거로 간주하면 안 됩니다. |
| Merchant MySQL 후보 | `merchant/drizzle.config.ts`는 MySQL이고 journal에는 `0000`–`0003` 기록. 통합 사본과 실제 `/home/ubuntu/work/tinkerbell-partner`의 `schema.ts` SHA-256이 동일함 | 실제 Merchant MySQL schema의 보존 가능한 후보는 확인됐지만 DB 연결·적용 상태는 미확인입니다. 실제 원본 디렉터리는 Git repository가 아니므로 별도 안전한 versioned recovery copy도 필요합니다. |

실제 DB 연결을 시도하지 않았고 자격증명 값, 사용자 row, 운영 데이터는 읽지 않았습니다. migration 파일이나 journal은 코드의 의도만 보여 주며 실제 DB에 적용된 상태를 증명하지 않습니다.

## 데이터 소유권 제안

| 도메인 | 현재 관찰된 데이터 위치 | 목표 책임 경계 |
|---|---|---|
| 인증 사용자 | Consumer MySQL `users.openId` 및 Merchant MySQL `users.id`/`openId`; 현재 Consumer coupon repository는 string subject를 `users.openId`로 확인하고 Merchant business API는 정수 `ctx.user.id`를 사용 | 기존 `openId`는 현재 저장소의 관찰값일 뿐 목표 인증 방식이 아닙니다. 새 요구사항은 앱별 휴대폰 인증 principal입니다. Consumer와 Merchant는 각각 별도 가입/세션을 가지며, 같은 휴대폰 번호만으로 자동 로그인·계정 병합·권한 상속을 하지 않습니다. 기존 계정 연결은 owner-approved mapping으로 별도 검증합니다. |
| 소비자 프로필·검색 지역 | Merchant 후보 schema의 `consumer_profiles`; Consumer 화면의 검색 지역 저장/필터 | 소비자의 개인 프로필과 검색 지역은 Consumer 의미로 유지합니다. 매장 주소 지역 또는 Merchant의 coupon target regions로 덮어쓰지 않습니다. |
| 사업자 계정·매장 | Merchant `business_accounts`, account/store members, `business_stores`, `business_store_assets` | Merchant 서버가 소유합니다. 계정 멤버십·매장 역할·사업자 검증을 통해 모든 조회/변경을 scope합니다. |
| 사업자 발행 쿠폰 | Merchant `business_coupons`; Consumer MySQL `consumerCoupons`도 별도로 존재 | Merchant coupon은 공개 대상 조건을 가진 원장 후보입니다. Consumer는 승인된 필드만 adapter/read projection에서 받아 기존 DTO와 화면을 유지합니다. 브라우저/Consumer가 Merchant DB를 직접 읽지 않습니다. |
| claim·쿠폰함·사용 | Consumer `consumerUserCoupons`와 Merchant `business_coupon_claims`/`business_coupon_redemptions`가 각각 존재 | 둘 중 하나만 claim·재고·사용의 canonical write 원장으로 정합니다. 다른 쪽은 호환 read projection 또는 이관 전 원본으로 둡니다. 중복 claim을 양쪽에 독립 기록하지 않습니다. |
| 주문·예약·대화 | Consumer `consumerOrders`/`consumerReservations`; Merchant `business_bookings`와 business conversations | 소비자 신청과 사업자 운영 상태 사이의 stable public ID·상태 전이 계약을 정한 후 연결합니다. 기존 채팅·예약 데이터를 migration 과정에서 초기화하지 않습니다. |
| 관리자 운영 데이터 | root Mock bridge 및 dashboard endpoint | 관리 화면은 서버 측 권한·감사 로그가 있는 운영 API/projection을 사용합니다. Mock은 운영 데이터 원장으로 승격하지 않습니다. 원본 domain mutation은 해당 소유 서비스로 전달합니다. |
| 민감 데이터·미디어 | Consumer identity verification/consents와 PIN 필드; Merchant 암호화 연락처·등록정보 및 storage-key 기반 asset | 키 소유권·암호화 형식·보존 정책이 확인되지 않으면 복호화/재암호화/복사하지 않습니다. 대시보드 공개 projection에 PII, PIN, raw storage key를 포함하지 않습니다. |

## 가입·연령 확인·개인정보 권한 요구사항

### 앱별 휴대폰 인증 및 매장 소유권

- Consumer는 휴대폰 인증만 완료하면 바로 사용할 수 있어야 합니다. Merchant는 Merchant 앱에서 별도 가입/휴대폰 인증을 하고, 사업자도 Consumer 앱 사용을 위해 Consumer 앱에서 다시 휴대폰 인증을 합니다. 동일 번호의 일치만으로 Consumer/Merchant principal을 병합하거나 앱 간 세션·역할을 공유하지 않습니다.
- verified Merchant phone의 기본 매장 수는 1개입니다. 추가 매장은 관리자 승인 후에만 등록·이용을 허용합니다. 각 store ID는 독립된 권한 scope, 대시보드, 설정을 가지며 승인/반려/변경 이력을 서버에서 남깁니다.
- 사용자가 다날 휴대폰 본인확인만을 가입 수단으로 지정했으며 카카오·네이버 등 소셜 가입은 제외합니다. 실제 다날 API/merchant contract, callback 검증·서버 credential 설정, response에 포함되는 신뢰 가능한 adult/minor 연령 결과 필드는 아직 확인·연결되지 않았습니다. 단순 SMS OTP는 나이 판정으로 취급하지 않습니다. OTP, 전체 전화번호, birth date 또는 본인확인 payload를 일반 로그나 공개 feed로 반환하지 않습니다.

### 성인 제한 쿠폰의 노출·claim 규칙

- 사업자가 쿠폰별로 “미성년자에게 비노출”을 선택할 수 있도록 정책을 저장합니다. 기존 쿠폰 및 선택하지 않은 쿠폰은 모든 연령 정책을 유지하며, 이 요구만을 이유로 기존 발행 쿠폰을 일괄 비공개하지 않습니다.
- 소비자 연령 상태는 서버가 신뢰하는 `ADULT`, `MINOR`, `UNKNOWN`의 세 가지 판정으로 취급합니다. 제한 쿠폰은 `ADULT`에만 feed/detail 응답으로 제공하며 `MINOR`와 `UNKNOWN`에는 목록·상세 모두 반환하지 않습니다. age가 브라우저에서 입력됐거나 인증되지 않았으면 `UNKNOWN`입니다.
- 서버는 feed 필터뿐 아니라 coupon ID로 직접 조회하는 endpoint와 claim endpoint에서도 사용자 age status와 쿠폰 정책을 재확인합니다. 프론트엔드에서 숨기기만 하거나 클라이언트가 전달한 나이로 eligibility를 판단하지 않습니다.
- 연령 확인 결과는 쿠폰 eligibility에 필요한 최소 형태로 저장/캐시하고, provider, assertion 시각, 재검증/만료 규칙을 정의합니다. 사업자·Consumer 공개 DTO에는 phone, full birth date 또는 verification payload를 포함하지 않습니다.

### 관리자 PII 조회 정책

- 일반 관리자 화면에서 제공된 성별·연령·프로필 지역은 조회할 수 있고 전화번호는 가운데 4자리를 마스킹합니다. 전체 전화번호를 반환할 수 있는 API 권한은 최고 관리자에게만 부여합니다.
- 최고 관리자 조회는 UI 숨김만으로 보호하지 않습니다. 서버의 전용 권한, 모든 full-phone 조회 audit, 적절한 logs/exports masking이 필요합니다. 저장 시에는 필요한 경우에만 정규화 휴대폰 원문을 encryption-at-rest하고, 중복 확인에 쓰는 별도 keyed lookup index의 key 관리와 rotation을 정합니다.
- age의 표시가 정확한 나이인지 연령대인지, 성별의 수집 선택지/필수 여부, 관리용 지역의 의미와 수집 시점은 미확정입니다. 인증만으로 곧바로 앱을 쓸 수 있다는 요구를 보존하며 profile 정보가 없다고 초기 Consumer 사용을 막지 않습니다. 관리용 지역은 Consumer 검색 지역, Merchant 주소/쿠폰 대상지역과 별도 필드입니다.

## 확인된 계약·무결성 격차

### 1. DB dialect와 schema 경로가 일치하지 않습니다

Consumer package에는 MySQL `drizzle/schema.ts`/`drizzle.config.ts`/`0000`–`0010` migration journal과, PostgreSQL `shared/db-schema.ts`/중첩 `drizzle/migrations/0001_consumer_shared_contract.sql`/PostgreSQL 안내 문서가 함께 있습니다. 서로 다른 `users`, `coupons`, wallet column/type, timestamp, foreign-key 의미를 가집니다. DB owner가 현재 어느 경로를 적용했는지 확인하기 전에는 중복 schema를 합치거나 둘 중 한쪽을 삭제하지 않습니다.

### 2. 사용자 신원 키가 앱 경계에서 다릅니다

현재 Consumer MySQL claim은 `consumerUserCoupons.userId`에 string subject를 저장하고, repository는 이를 `users.openId`와 대조합니다. Merchant `business_coupon_claims.consumerUserId`는 `users.id` 정수 FK입니다. 새 요구사항은 두 앱에서 별도 휴대폰 인증을 하는 것이며, 번호가 같더라도 자동으로 같은 principal이라고 추론하지 않습니다. 기존 데이터 연결에는 검증된 사용자 mapping이 필요합니다. 이메일·닉네임·전화번호를 추측 키로 사용하지 않습니다.

### 3. 월 1회 규칙이 두 앱에서 다른 키로 구현돼 있습니다

현재 Consumer policy는 NFKC/공백/한국어 소문자 정규화 상품명, Merchant ID, `originalPrice` 정수와 Asia/Seoul 월을 기준으로 중복을 검사합니다. MySQL repository는 사용자 row를 transaction에서 잠그고 같은 KST 월의 이전 claim을 비교하지만, `consumerUserCoupons`에는 이 복합 규칙을 보장하는 DB unique key가 없습니다.

Merchant는 서버에서 `monthKey`를 KST로 계산하지만 schema의 unique key는 `(couponId, consumerUserId, monthKey)`입니다. 이는 동일 매장의 서로 다른 coupon ID가 같은 상품/혜택 및 가격을 대표할 때 월 제한을 보장하지 않습니다. Merchant 쿠폰 입력/schema에는 현재 stable `productId`도 없습니다. 제품명 문자열을 무검증 상태로 DB key로 승격하지 말고, 서버가 확인한 stable offer/product ID와 정규화 가격의 의미(현재 Consumer는 `originalPrice`)를 계약으로 확정한 뒤 additive claim key와 unique constraint를 설계해야 합니다.

### 4. tenant 일치가 주로 애플리케이션 쿼리 검사에 의존합니다

Merchant coupon은 `accountId`와 `storeId`를 각각 참조하고 claim은 `couponId`와 `storeId`를 각각 참조하지만, 현 schema의 FK만으로 coupon/store/account 조합 일치를 강제하지 않습니다. Phase 3에서 서버 쿼리와 scope helper로 보강한 검사는 유지합니다. DB composite unique/FK 추가 전에는 교차 account/store orphan·불일치 row를 별도 staging preflight로 확인해야 합니다. 오류 row를 임의로 이동·삭제하지 않습니다.

### 5. 상태·PIN·지역 값은 무손실 매핑이 필요합니다

- Consumer coupon status(`ACTIVE`, `PAUSED`, `SOLD_OUT`, `EXPIRED`)와 Merchant status(`draft`, `active`, `paused`, `ended`, `closed`)는 단순 1:1 매핑이 아닙니다. `draft`는 공개 피드에 포함하지 않고, `closed`는 종료/품절/운영자 폐쇄 중 사유가 확인되기 전 `SOLD_OUT` 또는 `EXPIRED`로 임의 변환하지 않습니다.
- Consumer wallet(`ACTIVE`, `USED`, `EXPIRED`, `RETURNED`)과 Merchant claim(`available`, `redeemed`, `expired`, `closed`)도 다릅니다. `closed`의 의미·사유를 보존하고 확인하기 전에는 `RETURNED` 등으로 임의 치환하지 않습니다.
- Consumer MySQL schema에는 coupon/wallet `pin` 필드가 평문으로 정의돼 있습니다. Merchant store PIN은 hash 형태입니다. Consumer `pin`을 새 시스템으로 그대로 복사하지 않고, coupon-use의 권한은 server-side 검증 결과만 신뢰합니다.
- 공용 계약은 10자리 공식 행정동 코드를 사용하지만 Consumer `storeRegionCode`와 Merchant `dongCode` 컬럼 길이는 각각 128/20입니다. 실제 값이 모두 유효한 10자리 코드인지 확인하고, 매장 소재지와 사업자 coupon target region은 서로 다른 컬럼/의미로 유지합니다.
- Merchant의 미디어는 asset public ID와 소유권이 중요하고 Consumer schema에는 URL 필드가 있습니다. 삭제된 asset, raw storage key, 영속성이 확인되지 않은 임시 URL을 public projection에 노출하지 않습니다.

## 안전한 migration 진행안

1. **Go/no-go:** DB provider/dialect, 운영 원장 owner, Consumer/Partner 연결 관계와 migration history 확인 방식을 정합니다. 현재 managed database는 비활성화되어 있으므로 자동 활성화하지 않습니다.
2. **격리된 staging:** 운영 DB와 별도 credential·별도 schema/instance를 사용합니다. WebDev managed DB는 development와 published runtime이 같은 DB를 공유하므로 production data를 보호해야 하는 검증용 복사본으로 간주하면 안 됩니다.
3. **백업·복구 리허설:** DB owner가 승인한 snapshot/export로 staging 복구를 성공시킵니다. 백업 존재만으로 충분하다고 간주하지 않고, 실제 복원 결과와 복구 범위·시간을 확인합니다.
4. **Read-only preflight:** 테이블별 count, ID 충돌, orphan/FK scope 불일치, 중복 claim key, 월 제한 불일치, enum 상태 분포, 잘못된/비공식 지역 코드, media ownership을 집계합니다. 개인정보·PIN 원문은 보고서에 출력하지 않습니다. 결과와 중복 해소 계획 없이는 unique constraint를 추가하지 않습니다.
5. **Additive expand:** staging에서 stable product/offer key, canonical user mapping, claim scope/month 등 승인된 변경을 nullable/additive 형태로 먼저 준비합니다. 애플리케이션의 서버 권한 검사와 기존 기능은 유지합니다. 자동 drop/rename/초기화는 금지합니다.
6. **멱등 backfill:** 보존 가능한 public ID와 원본 식별자를 mapping ledger/run ID에 남깁니다. 행위 상태와 KST month를 검증 가능한 규칙으로 변환하고 source IDs를 추적합니다. 실패 시 재시도해도 같은 목적 row가 중복 생성되지 않게 합니다.
7. **대조 검증:** 테이블별 row count, status별 count, 재고 합계, user/store/coupon/claim 관계, id mapping, 10자리 target code, claim scope unique 결과를 staging에서 대조합니다. 동일 샘플의 Consumer DTO가 승인 계약과 일치하는지 확인합니다.
8. **Read-only canary:** 승인된 staging에서 사업자가 발행한 공개 가능 coupon feed를 server-to-server adapter로 읽어 Consumer의 기존 `ConsumerCouponDto`에 투영합니다. 사용자 claim/사용 쓰기는 별도 승인 전까지 수행하지 않습니다.
9. **별도 승인된 cutover:** 소스는 보존하고 이전 경로를 read-only로 둡니다. authoritative claim/wallet·replay·감사·rollback 정책이 검증된 뒤에만 write 경로를 한 번에 전환합니다. dual-write를 임시로 양쪽 DB에 하는 방식은 피합니다.
10. **복구/보존:** cutover 전에는 feature flag/read 경로를 이전 source로 되돌릴 수 있게 합니다. 새 원장에 쓰기가 시작된 후에는 새 데이터를 이전 원장에 무비판 복사하지 않습니다. 승인된 복구 지침에 따라 이전 snapshot을 별도 복원하고, cutover 이전 테이블은 복구 창과 데이터 대조 확인이 끝날 때까지 삭제하지 않습니다.

## 범위와 검증 기록

이번 Phase 4 준비에서 변경 예정/대상인 것은 `plan.md`의 읽기 전용 Phase 4 설명과 이 보고서, 별도 blocker 보고서뿐입니다. Consumer app/source/schema/migrations, Merchant app/source/schema/migrations, coupon contract, root API, `TODO.md`는 수정하지 않습니다. 실제 DB나 운영 사용자 데이터에 접근하지 않았고 `pnpm db:push`, `pnpm db:migrate`, `drizzle-kit migrate`, deploy, Git push도 실행하지 않았습니다.

문서 변경 후에는 `git diff --check`와 SHA-256 비교로 Consumer source/schema, Merchant coupon source/schema, shared coupon contract 및 `TODO.md` 불변을 확인합니다. 앱 코드가 바뀌지 않으므로 코드 빌드/테스트를 DB 검증으로 대체하지 않으며, 운영 이관 성공으로 표현하지 않습니다.

## 확인 근거 파일

- `webdev.config GET config`: database disabled, no declared secrets, auto-publish enabled.
- `drizzle/schema.ts`, `drizzle/meta/_journal.json`: root starter schema.
- `consumer/drizzle.config.ts`, `consumer/drizzle/schema.ts`, `consumer/drizzle/meta/_journal.json`, `consumer/server/db.ts`, `consumer/server/consumer-db-repository.ts`.
- `consumer/shared/db-schema.ts`, `consumer/drizzle/migrations/0001_consumer_shared_contract.sql`, `consumer/docs/integration-contract.md`.
- `consumer/shared/consumer-coupon-policy.ts`, `consumer/server/consumer-api.ts`.
- `merchant/drizzle.config.ts`, `merchant/drizzle/schema.ts`, `merchant/drizzle/meta/_journal.json`, `merchant/server/business/coupons.ts`.
- `packages/coupon-contract/src/v1.ts`, `docs/COUPON-FEED-CONTRACT-DRAFT-V1.md`, `docs/COMMERCIALIZATION-PHASE1-AUDIT.md`.


## 2026-10-25 메타데이터 상태 갱신 및 안전 경계

root 스키마의 애플리케이션 테이블 10개가 메타데이터에서 확인됨. __drizzle_migrations 테이블은 별도로 존재하지만, 이력 행은 조회하지 않음.

이번 갱신은 `information_schema.tables`, `information_schema.columns`, `information_schema.statistics`와 저장소의 정적 스키마·마이그레이션 정의만 대조했다. 비즈니스 테이블의 실제 행/건수/개인정보는 조회하지 않았고, 데이터 수정·테이블 생성·migration 실행·Merchant 데이터 및 Preview Mock 이관/병합을 수행하지 않았다. 위 2026-10-22 현황은 당시 점검 시점의 결과로 보존한다.
