# 팅커벨 통합 소스 전달 안내

작성 기준: 2026-10-31

## 포함 범위

이 저장소는 관리자 콘솔, 소비자 웹, 사업자 웹과 세 앱이 함께 쓰는 루트 통합 Node API를 포함합니다. 정적 프런트엔드는 Vercel에서 각기 배포하고, 운영 API는 `https://api.tkb.ai.kr`의 단일 WAS 서버로 보내도록 구성했습니다. Admin·Merchant tRPC는 `/api/trpc`, Consumer REST는 `/api/v1`을 사용합니다. Consumer 보유 쿠폰·사용 이력은 Merchant 쿠폰·claim·redemption 테이블에 공유 저장합니다.

관리자 심사는 19세 전용과 본사 부담 무료 발행에만 적용됩니다. 구독 혜택 무료 쿠폰은 별도 정책으로 즉시 노출하며, 월 50건 제한은 multiplier를 적용하지 않은 매장별 `quantity` 합계입니다. 일반 쿠폰의 발급 슬롯은 `max(0, quantity × distributionMultiplier − issuedCount)`, 구독 혜택 무료 쿠폰은 `max(0, quantity − issuedCount)`입니다. 성공한 claim에서만 슬롯을 원자적으로 한 번 차감하고, 매장별 quota 확인과 새 쿠폰 삽입은 같은 잠금 트랜잭션에서 처리합니다. Redemption과 사업자 구독 종료는 이미 받은 쿠폰을 다시 차감·회수하지 않습니다.

## MariaDB 기준선과 마이그레이션

`deploy/mariadb/migrations/0000_unified_base.sql`은 54개 테이블을 만드는 **새 빈 전용 MariaDB 10.11 DB용 스키마**입니다. 구형 Consumer 전용 `consumerCoupons`·`consumerUserCoupons` 중복 테이블은 만들지 않습니다. 이 파일에는 운영 고객·사업자·쿠폰 테스트 데이터나 비밀값이 포함되어 있지 않습니다. 실제 DB에 이 기준선을 적용하지 않았습니다.

배포 ZIP에는 PostgreSQL/Supabase 초안 SQL, 별도 Mock 스테이징 DB SQL, 과거 DB 차단 조사 초안을 넣지 않았습니다. 외부 운영 DB용 유일한 기준선은 `deploy/mariadb/migrations/0000_unified_base.sql`입니다.

외부 migration 실행은 `pnpm db:migrate:external`로 연결하며, `MIGRATION_DATABASE_URL`의 DB 이름과 `MIGRATION_EXPECTED_DATABASE` 일치 및 빈 초기 스키마 검사를 통과해야 Drizzle이 실행됩니다. 비어 있지 않은 비-Drizzle DB는 차단됩니다. 기존 Drizzle DB의 후속 migration은 백업·대상 확인 후 `MIGRATION_ALLOW_EXISTING_DRIZZLE_SCHEMA=true`를 명시한 경우에만 허용됩니다. 앱 기동 시 migration은 자동 실행되지 않습니다. 운영 데이터가 있거나 테스트 데이터가 필요하면 별도의 비운영 staging DB를 사용해야 합니다.

## GitHub와 Vercel

ZIP을 새 GitHub 저장소에 올릴 때 ZIP 파일 자체를 넣지 말고, 압축을 푼 최상위 파일과 폴더를 저장소 루트에 올립니다. 실제 `.env`, `node_modules`, 빌드 산출물은 포함하지 않습니다.

| 앱 | Root Directory | Install Command | Build Command | Output Directory |
|---|---|---|---|---|
| 관리자 | `.` | `pnpm install --frozen-lockfile --prod=false` | `pnpm run build:static` | `dist/public` |
| 소비자 | `consumer` | `pnpm install --frozen-lockfile --prod=false` | `pnpm exec vite build` | `dist/public` |
| 사업자 | `merchant` | `pnpm install --frozen-lockfile --prod=false` | `pnpm run build:static` | `dist/public` |

소비자·사업자 Vercel 프로젝트는 저장소 루트의 공용 `packages/` 코드를 읽도록 **Include source files outside of the Root Directory in the Build Step**를 켭니다. 세 `vercel.json`의 `/api/*` rewrite는 동일한 API origin으로 이어집니다. API 서버가 실제 HTTPS 응답을 주기 전에는 이 rewrite를 운영 연결 성공으로 간주하지 마세요. `consumer/server/index.ts`와 `merchant/server/index.ts`는 별도 운영 API로 띄우지 않습니다.

## 현재 미완료인 운영 전제

외부 업체의 WEB→WAS TCP 3000 허용, `api.tkb.ai.kr` DNS/TLS, 빈 MariaDB 생성 및 실제 migration, 외부 OAuth/서명 설정, 실제 관리자 계정 확인, 세 Vercel 프로젝트의 live API 응답은 완료로 확인되지 않았습니다. `/api/health`는 process liveness만 확인하며 DB 연결·인증·쿠폰 저장을 보증하지 않습니다. 그러므로 이 ZIP은 배포 준비물이지 외부 서버에 배포되었거나 운영 DB에 연결됐다는 증거가 아닙니다.

## 아이콘 파일

요청한 소비자·사업자·관리자용 투명 PNG 아이콘 3종은 생성 요청이 완료 파일로 확인되지 않아 이 ZIP에 포함하지 않았습니다. 검증되지 않은 placeholder를 최종 아이콘으로 전달하지 않습니다.

## 검증 기록

루트에서 `pnpm check` 및 전체 66개 테스트 파일의 308개 테스트가 통과했습니다. 관리자·소비자·사업자 각각의 Vercel 방식 frozen install과 정적 빌드도 성공했습니다. 일부 번들은 500KB 초과 경고가 있지만 빌드 실패는 아닙니다. 로컬 Preview와 Mock 피드는 외부 MariaDB에 대한 실서비스 종단 간 검증과 다릅니다.
