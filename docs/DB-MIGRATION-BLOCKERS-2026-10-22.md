# Phase 4 DB 이관 blockers — 2026-10-22

**상태:** 모든 항목은 읽기 전용 소스·프로젝트 설정 조사에서 확인했습니다. DB 접속이나 데이터 변경은 하지 않았습니다. 아래 항목이 해소되고 staging 및 migration이 별도 승인되기 전에는 DDL·backfill·cutover를 진행하지 않습니다.

## 실행을 막는 항목

1. **DB가 구성되지 않음:** 현재 WebDev 프로젝트의 `database=false`, secrets 선언 없음. 현재 Sandbox shell에서는 `DATABASE_URL`, `DRIZZLE_DATABASE_URL`이 설정되지 않았습니다. DB owner, endpoint, 적용 schema/migration ID, 실제 row 상태를 확인할 수 없습니다.
2. **Consumer dialect 충돌:** Consumer runtime schema·connector·migration journal은 MySQL입니다. 동시에 `consumer/shared/db-schema.ts` 및 `consumer/drizzle/migrations/0001_consumer_shared_contract.sql`은 PostgreSQL이고 Consumer 문서도 PostgreSQL runner를 가리킵니다. 이 중 어떤 경로가 폐기된 초안인지 확정해야 합니다.
3. **원장·claim table 중복:** Consumer `consumerCoupons`/`consumerUserCoupons`와 Merchant `business_coupons`/`business_coupon_claims`/`business_coupon_redemptions`가 별도 존재합니다. Merchant MySQL은 원장 후보이지 실제 운영 DB로 검증된 상태가 아닙니다. 어떤 테이블을 단일 write source로 둘지 결정해야 합니다.
4. **Identity subject 매핑 미확정:** Consumer user coupon은 string `openId` subject를 사용하고 Merchant claim은 integer `users.id`를 사용합니다. 동일 OAuth issuer/audience/database와 subject mapping을 검증해야 합니다.
5. **월 제한 DB 제약 불일치:** 현재 Consumer 정책은 같은 Merchant·정규화 상품·`originalPrice`·KST month를 비교합니다. Consumer MySQL에는 해당 조합의 unique constraint가 없습니다. Merchant unique key는 coupon ID + user + month라서 다른 coupon ID의 동일 상품/가격을 막지 않습니다. Merchant 안정 `productId`도 schema/input에 없습니다.
6. **교차 tenant 복합 관계 미강제:** Merchant coupon/store/account와 claim/coupon/store는 현재 schema에서 독립 FK 조합입니다. 애플리케이션 scope 검사만으로 DB 전체의 교차-account/store 불일치 row가 없다고 단정할 수 없습니다. staging preflight 후 composite constraints를 additive로 도입해야 합니다.
7. **상태·PIN 이전 규칙 미확정:** Consumer와 Merchant의 coupon/claim status enum 의미가 일치하지 않습니다. Consumer MySQL schema에는 평문 PIN 필드가 있으나 Merchant PIN은 hash 기반입니다. 평문 PIN 이전 금지 및 상태별 원본 reason 보존 규칙이 승인돼야 합니다.
8. **지역 데이터와 미디어 provenance 미검증:** 공식 10자리 행정동 코드 분포, 매장 주소 지역과 coupon target 지역의 분리, Merchant asset ownership/public URL은 DB가 없어 검사할 수 없습니다.
9. **백업·복구·격리 staging 없음:** 데이터베이스 지침상 managed development와 published runtime은 같은 DB를 공유합니다. staging별 복구 테스트 및 migration recovery procedure를 확인하지 못했습니다. sandbox managed DB를 production과 분리된 test DB로 가정할 수 없습니다.
10. **저장·배포 위험:** WebDev `publishing.auto_publish=true`이고 작업트리에 선행 미커밋 변경이 있습니다. 이 작업에서는 commit/push/checkpoint를 하지 않습니다. 자동배포 상태를 유지한 채 DB 관련 변경을 원격에 올리는 것도 금지합니다.

## 다음 Go/No-go 결정

DB 작업을 실제로 시작하기 전에 다음을 project owner가 확인해야 합니다.

1. 운영·staging 각각의 DB provider/dialect 및 소유자. 후보는 코드에 맞는 MySQL이지만 확정된 선택은 아닙니다.
2. Consumer PostgreSQL schema/migration 경로가 폐기된 초안인지, 아니면 별도 서비스로 유지되는지.
3. 승인된 staging DSN의 분리 상태 및 실제로 복원 가능한 backup/restore 절차. 비밀값은 채팅/코드에 올리지 않습니다.
4. 공통 사용자 식별자의 canonical subject와 `openId`–`users.id` 매핑 방법.
5. 쿠폰 feed·claim·wallet·redemption의 단일 authoritative source 및 `available/closed`와 `ACTIVE/RETURNED` 등의 상태 매핑.
6. 월 제한의 stable product/offer key와 canonical price. 현재 Consumer 구현은 `originalPrice`를 비교하지만 Merchant 측에 stable `productId`가 없습니다.
7. staging 데이터 품질 결과와 duplicate/orphan row의 owner-approved remediation.
8. Consumer coupon UI/API/DTO/PIN·예약/쿠폰함 동결 범위와 데이터 이관 사이의 승인된 변경 경계.

## 추가된 가입·연령 노출·관리자 개인정보 요구

- **다날 연동 계약 미확인:** 사용자는 가입/본인확인 수단을 다날 휴대폰 인증 하나로 지정했고 카카오·네이버 등 소셜 가입은 제외했습니다. Consumer 즉시 이용, Merchant 앱 별도 가입, 사업자의 Consumer 재인증을 연결할 실제 다날 API/merchant contract, callback 검증 및 server credential 설정은 아직 없습니다. 다날 응답에서 서버가 신뢰할 수 있는 adult/minor 판정 필드도 확인해야 하며, 단순 SMS OTP로 연령을 대체하면 안 됩니다.
- **앱별 계정 분리/기존 계정 매핑 미결:** 같은 번호를 Consumer와 Merchant에서 각각 확인하더라도 계정·세션·권한은 자동 병합하지 않습니다. 현재 데이터에는 `openId` 및 numeric user ID가 있으므로, 기존 계정의 별도 phone principal 전환·연결 절차가 필요합니다.
- **사업자 매장 한도 및 승인흐름 미정:** verified Merchant phone당 기본 1개 매장, 두 번째 이후는 관리자 승인 후 사용한다는 규칙을 server authorization과 DB unique/approval state로 구현해야 합니다. 승인 주체, 반려/재신청, 번호 변경, 폐점/계정 이관의 처리 규칙을 정해야 합니다.
- **제한 쿠폰의 다날 연령 assertion 미연결:** 사업자가 `미성년자에게 비노출`을 선택한 쿠폰은 다날 결과로 verified adult인 계정에만 보여 주고, minor와 age unknown은 feed/detail에서 반환하지 않아야 합니다. ID 직접 조회와 claim도 서버에서 재검사해야 합니다. 현재 Consumer/Merchant feed contract·schema/API에는 다날 연령 assertion과 해당 eligibility policy가 연결돼 있지 않습니다.
- **프로필 항목의 의미·수집 방식 미정:** 관리자가 성별·지역·나이를 보는 요구는 추가됐지만 성별 값/선택지, 지역이 거주 프로필인지, 나이가 정확한 나이인지 연령대인지, 각각의 수집 시점과 requiredness는 정하지 않았습니다. 휴대폰 인증만으로 즉시 가입된다는 조건을 보존해야 하며, 이 값은 휴대폰 번호에서 추정할 수 없습니다.
- **관리자 역할·조회 감사 미구현:** 일반 관리자에게는 전화번호 가운데 4자리를 가려 제공하고 전체 전화번호 API는 최고 관리자만 허용해야 합니다. 이 규칙을 서버에서 강제하고, full-phone 조회마다 audit을 남기며 logs/exports도 마스킹해야 합니다. 최고 관리자 지정·회수 및 긴급 접근 절차를 정해야 합니다.
- **전화번호 보안 및 법무/동의 검토:** full phone 조회가 필요한 만큼 암호화·lookup index의 key 관리, OTP/연령 assertion retention, 사용자 고지·동의·삭제/정정 정책을 정해야 합니다. 정책 승인 전에는 전화번호·성별·나이·지역의 production 복사나 신규 수집을 시작하지 않습니다.

## 미수행 확인

- DB capability 활성화, external secret 설정, DB 접속/읽기/쓰기
- migration 생성·적용, backfill, trigger/dual-write, 데이터 삭제·발행
- payment, deployment, commit, push, checkpoint
- `TODO.md`, Consumer/Merchant coupon source·schema·migration 변경

세부 소유권 제안과 additive migration 단계는 `docs/DB-MIGRATION-READINESS-2026-10-22.md`를 참조합니다.
