# 팅커벨 소비자·사업자 상용화 — 1단계 데이터·권한 감사

**작성일:** 2026-10-22  
**상태:** 읽기 전용 감사 완료. 코드, DB, 자격 증명, 배포 설정은 이번 단계에서 변경하지 않았습니다.

## 핵심 결론

현재 화면에 보이는 사업자 쿠폰 발행과 소비자 쿠폰 노출은 상용 환경에서 하나의 영속 데이터 흐름으로 연결되어 있지 않습니다. 통합 프로젝트의 중앙 브리지는 프로세스 메모리에만 저장되는 Mock이고, Consumer는 별도 MySQL 스키마 또는 메모리 저장소를 사용합니다. 실제 사업자 앱에는 매장·계정·쿠폰·클레임·사용 검증 테이블과 서버 측 매장 권한 검사가 있지만, 소비자용 쿠폰 피드 API는 없습니다. 따라서 지금 상태로는 실제 사업자가 발행한 쿠폰이 상용 Consumer 피드에 안정적으로 전달된다고 볼 수 없습니다.

상용화 후보의 단일 쿠폰 원장은 **실제 사업자 앱의 서버와 MySQL 데이터 모델**입니다. 계정·매장 멤버십, 쿠폰 상태 전이, 재고·클레임, PIN 검증과 감사 기록이 이미 서버 경계 안에 있기 때문입니다. 다만 실제 DB 연결과 적용된 마이그레이션은 조회·검증하지 않았으므로, 아직 확정된 운영 원장으로 간주하면 안 됩니다. 중앙 Mock을 운영 원장으로 승격하거나 Consumer와 사업자 앱이 각자 쿠폰 테이블에 이중 기록하는 방식은 권장하지 않습니다.

## 이번 단계에서 확인한 범위

- `/home/ubuntu/tinkops`의 프로젝트 설정, 스키마, 중앙 Mock·브리지, Consumer 쿠폰 피드 경로를 소스 수준에서 확인했습니다.
- 실제 사업자 앱인 `/home/ubuntu/work/tinkerbell-partner`의 인증, 계정·매장 소유권, 쿠폰 생성·발행·클레임·PIN 검증 경로를 소스 수준에서 확인했습니다.
- 보안 blocker 보고서와 관련 테스트 범위를 검토했습니다.
- 운영 DB에 연결하지 않았고, DB 존재·자격 증명 값·실제 사용자 데이터를 읽지 않았습니다. 마이그레이션·배포·Git push도 하지 않았습니다.

## 확인된 현재 구조

| 영역 | 확인 결과 | 상용화 의미 |
|---|---|---|
| 통합 WebDev 프로젝트 | WebDev 설정에서 `database=false`, `server=true`, 포트 3000 및 3001·3002 Preview endpoint가 확인됐습니다. 자동 배포는 활성화되어 있습니다. | 통합 프로젝트의 관리형 DB는 아직 선택·활성화되지 않았습니다. DB 기능 활성화와 운영 migration은 별도 결정이 필요합니다. 자동 배포가 활성화되어 있으므로 검토되지 않은 커밋을 원격 `main`에 올리면 안 됩니다. |
| 통합 루트 DB 스키마 | `drizzle/schema.ts` 및 루트 초기 migration의 영속 도메인은 사용자 테이블 중심입니다. 쿠폰·매장·tenant·클레임 원장은 없습니다. | 중앙 루트 DB가 현재 쿠폰 시스템의 단일 원장이 아닙니다. |
| 중앙 Mock 브리지 | `server/mock/central-store.ts`는 쿠폰·매장·클레임·예약 등을 Node 프로세스의 Map/배열에 보유합니다. 프로세스 재시작 뒤 같은 상용 데이터를 복구할 수 없습니다. | 개발 비교용으로만 취급해야 합니다. 재고·중복 요청·실시간 이벤트의 운영 내구성을 제공하지 않습니다. |
| Consumer | `consumer/client`에는 `createDangamApi → useSharedConsumerFeed → sharedConsumerBridge → Home` 어댑터 경로가 있습니다. 이 UI 경계는 유지하고 데이터 소스만 교체할 수 있습니다. Consumer MySQL 스키마와 migration 파일은 있으나, 이 Sandbox checkout에는 `.env`와 `DATABASE_URL`이 없어서 여기서 서버를 실행하면 메모리 개발 저장소를 선택합니다. 배포 DB 상태는 확인하지 않았습니다. |
| Consumer 쿠폰 저장소 | DB repository, 개발 메모리 repository, 별도 `shared-coupons` 메모리 Map이 서로 독립적으로 존재합니다. Consumer REST 피드는 이 세 저장소를 하나의 영속 원장으로 취급하지 않습니다. | 운영 피드·지갑·클레임을 서로 다른 소스에서 합치는 현재 호환 계층은 상용 원장으로 사용할 수 없습니다. |
| 실제 사업자 | `server/business/coupons.ts`는 인증된 사용자와 `requireStoreAccess`를 거쳐 쿠폰을 생성하고 `draft`로 저장합니다. 발행/상태 전이, 클레임 용량, 월 제한, PIN 검증도 서버 절차에 있습니다. 계정 owner/admin, 매장 manager/operator/viewer 역할이 구분됩니다. | 사업자 로컬 서버의 권한 경계는 살려야 합니다. Consumer가 사업자 전용 `business.coupons.list`를 직접 호출해서는 안 됩니다. |
| 사업자→중앙 브리지 | `VITE_CENTRAL_MOCK_URL` 설정 시 선택된 business procedure가 브라우저에서 중앙 Mock으로 직접 라우팅되고, 자격 증명 쿠키는 전달되지 않습니다. 이 경로는 테스트용이며 tenant 서비스 자격 증명을 전달하는 서버 중계가 아닙니다. | 실서비스에서 켜면 중앙 production tenant 검증과 호환되지 않거나, 개발 환경에서는 인증이 우회될 수 있습니다. 브라우저에 tenant 비밀값을 넣는 해결은 금지해야 합니다. |
| 저장소 관리 | `/home/ubuntu/work/tinkerbell-partner`는 Git 저장소가 아닙니다. 통합 `/home/ubuntu/tinkops` Git 작업 트리에는 이번 상용화 점검 전부터 여러 미커밋 변경이 있습니다. | 두 프로젝트의 변경 이력·복구 경로를 확정하기 전까지 사업자 원본을 덮어쓰거나 전체 파일을 교체하지 않습니다. |

## 상용 환경 전환 전 차단 항목

### 1. 공개 Mock 관리 API와 사용자 범위

- 통합 `ops.*` 라우터는 현재 `publicProcedure`이며 demo 상태를 변경·초기화할 수 있습니다. production router에서 제거하거나 별도 실제 관리자 권한 및 감사 로그로 보호하기 전에는 외부 상용 접근을 허용하면 안 됩니다.
- 중앙 Mock Consumer endpoint는 `x-user-id` 또는 공유 기본 ID를 사용하며, 이벤트 SSE는 인증·사용자 범위가 없습니다. 운영 Consumer 지갑·클레임·SSE에 재사용하면 안 됩니다.
- 사업자 구독 조회 및 SMS/알림톡 Mock 경로는 일반 store tenant middleware 밖에 있으며 독립적인 계정/서비스 인증이 확인되지 않았습니다. 실 provider 연결 전 비활성화하거나 별도 scope·동의·속도 제한·감사를 구현해야 합니다.
- 중앙 tenant helper는 production에서 store별 토큰을 fail-closed로 확인하지만, 개발에서는 허용하며 실제 Merchant 사용자의 계정/역할 체계는 확인하지 않습니다. store 토큰은 사용자의 역할 검사를 대체하지 않습니다.

### 2. 브라우저에서 중앙 운영 쓰기를 호출하는 설계

중앙 tenant 검증은 `x-merchant-store-id`와 서버에 설정된 tenant token을 기대합니다. 실제 Partner의 브라우저 분기에는 이 경계에 필요한 서버 인증·사용자 역할 검증·store token이 없습니다. 이 문제를 브라우저에 secret을 추가하거나 CORS를 넓혀 해결하면 credential 유출 위험이 생깁니다.

필요한 안전 경계는 **Partner backend → 인증된 서버 간 서비스 API**입니다. 브로커가 먼저 partner 사용자의 session과 `requireStoreAccess` 및 발행 자격을 확인한 다음, 서버 비밀 저장소에서 scoped credential을 가져와 요청을 전달해야 합니다. Consumer 요청은 검증된 Consumer subject로 처리하며, browser-supplied identity/header를 소유권 근거로 믿지 않습니다.

### 3. 쿠폰 데이터 계약 차이

- Partner DB, Consumer DB, root central bridge의 상태 명칭과 재고 변경 시점이 다릅니다. 현재 수량은 claim 시점 또는 redemption 시점에 서로 다르게 변할 수 있습니다.
- 중앙 Business REST 응답은 일부 반경값을 5km로 대체하고, REST 입력의 이미지 필드를 저장·반환하지 않는 경로가 확인됐습니다. tRPC와 REST를 동일 계약으로 취급하면 값이 바뀌거나 미디어가 사라질 수 있습니다.
- Consumer schema에는 raw PIN 값을 저장하는 필드가 있습니다. 상용화 계약에서는 검증 PIN을 소비자 응답이나 재사용 가능한 쿠폰 DTO에 싣지 않아야 합니다.
- Coupon feed 응답은 현재 cursor pagination, 단일 상태 표기, eligibility 이유, media ownership/provenance 및 durable event replay 계약이 없습니다.

## 권장 상용화 진행 순서

1. **작업 원본과 데이터 원장 후보를 고정합니다.** 실제 사업자 앱을 Git으로 관리할 수 있는 안전한 저장소/복구본을 준비합니다. 사업자 MySQL 연결·migration 상태는 값 노출 없이 연결 여부와 버전만 확인합니다. 운영 DB 쓰기는 하지 않습니다. 이때 사업자 서버를 원장 후보로 삼되, 실제 DB 상태 확인 전에는 확정으로 표시하지 않습니다.
2. **공식 쿠폰 계약을 먼저 확정합니다.** versioned feed envelope, public coupon/store/merchant ID, KST date-only cutoff, currency/가격, target region code semantics, media ownership, active/paused/expired, remaining/claimability, Consumer wallet 상태 매핑, error/idempotency/pagination/event ID를 정의합니다. 현재 Consumer `ConsumerCouponDto`와 Home UI는 adapter 뒤에서 그대로 유지합니다.
3. **테스트만으로 권한 경계를 고정합니다.** 두 tenant·두 매장을 갖는 폐기 가능한 fixture에서 unauthenticated, wrong-store, viewer/operator 및 cross-store ID 요청이 거부되고 데이터가 바뀌지 않는지 검증합니다. Root public Mock routes의 production negative test도 추가합니다. 테스트는 운영 DB·현재 shared Mock singleton을 사용하지 않습니다.
4. **서버 간 read-only Consumer feed를 별도 구현합니다.** 승인된 후보 원장에서 공개 가능한 필드만 투영하고, verified account/store, active 상태, 날짜, 잔여수량을 서버에서 확인합니다. Consumer는 사업자 command endpoint가 아니라 이 feed를 사용합니다. 브라우저에는 tenant credential을 노출하지 않습니다.
5. **클레임·쿠폰함·사용 상태를 그 다음 연결합니다.** 기존 월 1회 KST 정책, idempotency, 재고/클레임 transaction, booking, PIN server-authoritative validation, 반환·만료 의미를 단일 원장 규칙에 맞춥니다. Consumer 쿠폰 UI/DTO는 필요한 adapter 외에는 동결합니다.
6. **영속 이벤트와 운영 추적을 추가합니다.** domain write와 outbox/audit를 같은 transaction으로 기록하고, event ID·재시도·replay/cursor·dead-letter 관측을 구현한 뒤 실시간 UI 갱신을 연결합니다.
7. **승인된 staging에서 additive migration과 reconciliation을 합니다.** 스키마 소유자·백업·롤백·데이터 출처를 확인하고, 샘플/중복/누락 비교 후 단계적 read/write 전환을 합니다. production migration, data backfill, deployment는 별도 승인과 점검 후에만 수행합니다.

## 진행 상태 및 아직 하지 않은 일

- 이번 단계에서는 코드/DB 스키마/사용자 데이터/자격 증명/서버/배포를 변경하지 않았습니다.
- managed DB 활성화, MySQL 연결 여부 확인, 운영 migration/backfill, central token 발급, OAuth 변경, production API 호출, Git commit/push, auto-publish 실행을 하지 않았습니다.
- 현재 Consumer UI에서 쿠폰 디자인을 새로 만들거나 `Home.tsx` 쿠폰 로직을 수정하지 않았습니다.
- 아직 해결되지 않은 게이트는 **(a) 실제 원장 DB/owner와 staging의 확인, (b) 실제 Partner source의 버전관리·백업, (c) versioned contract 승인, (d) server-to-server identity 방식**입니다.

## 감사 근거 파일

- `/home/ubuntu/tinkops/SECURITY-BLOCKERS-2026-10-21.md`
- `/home/ubuntu/tinkops/server/mock/central-store.ts`
- `/home/ubuntu/tinkops/server/mock/bridge-router.ts`
- `/home/ubuntu/tinkops/server/mock/merchant-tenant-auth.ts`
- `/home/ubuntu/tinkops/consumer/server/consumer-api.ts`
- `/home/ubuntu/tinkops/consumer/server/shared-coupons.ts`
- `/home/ubuntu/tinkops/consumer/drizzle/schema.ts`
- `/home/ubuntu/work/tinkerbell-partner/server/business/coupons.ts`
- `/home/ubuntu/work/tinkerbell-partner/server/business/access.ts`
- `/home/ubuntu/work/tinkerbell-partner/drizzle/schema.ts`
