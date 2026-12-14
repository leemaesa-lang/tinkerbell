# 팅커벨 소비자 앱

팅커벨(DANGAM/Tinkerbell DC) 소비자 앱의 현재 소스 코드와 관리자 대시보드 연동용 계약·스키마를 포함한 React 19 + Vite + Tailwind 4 + tRPC 프로젝트입니다.

## 요구 환경

- Node.js 22 이상
- pnpm
- MySQL/TiDB 호환 `DATABASE_URL`
- Manus OAuth 및 서버 기능을 사용하는 경우 프로젝트 환경변수 설정

## 로컬 실행

```bash
pnpm install
pnpm dev
```

개발 서버는 Vite가 제공하는 주소로 접속합니다.

## 검증 및 빌드

```bash
pnpm test -- --run
pnpm run check
pnpm run build
```

현재 체크포인트 기준 전체 테스트 154개가 통과했습니다.

## 데이터베이스

- Root MySQL을 단일 기준 데이터베이스(SSoT)로 사용한다. Consumer의 `drizzle/schema.ts` 및 `drizzle.config.ts`는 현재 MySQL 전용 Consumer 경로이며 Root schema의 대체물이 아니다. 설정은 `./drizzle/schema.ts`, `out: ./drizzle`, `dialect: mysql`을 지정한다.
- **DEPRECATED / ARCHIVED - Root MySQL 기준 — 적용 금지:** `shared/db-schema.ts`와 `drizzle/migrations/0001_consumer_shared_contract.sql`은 과거 PostgreSQL 초안이다. 역사 참조를 위해 원본을 보존하지만 PostgreSQL runner로 실행하거나 Root, shared, staging, production DB에 적용하지 않는다.
- 2026-10-25 정적 조사에서는 두 PostgreSQL 초안의 runtime import, 빌드/CI 실행 경로, Consumer MySQL migration journal 등록을 찾지 못했다. 다만 `tsconfig.json`의 `shared/**/*` 포함으로 `shared/db-schema.ts`는 타입 검사 범위에 남아 있고 `pg`/`@types/pg` 패키지도 manifest에 남아 있다. 따라서 “참조가 전혀 없음”이 아니라 “DB 실행 경로는 확인되지 않음”으로 분류한다.
- 이전의 `pnpm drizzle-kit generate` 및 `pnpm db:push` 안내는 이 PostgreSQL 초안에 대한 실행 지시가 아니며, Root/shared/production DB를 대상으로 사용하지 않는다. Consumer `db:*` 스크립트는 fail-closed guard가 적용된 별도 local 경로이고, 이 문서는 migration 실행을 승인하지 않는다. Root schema 변경은 승인된 Root 전용 절차만 따른다.

이 정적 분류는 어떤 외부 데이터베이스에 해당 초안이 과거 적용되었는지 확인하거나 보증하지 않는다.

운영 데이터베이스의 실제 데이터는 이 소스 압축본에 포함되지 않는다.

## 주요 폴더

```text
client/src/pages/       화면 및 SPA 상태 기반 내비게이션
client/src/components/  공통 UI 컴포넌트
client/src/index.css    모바일 우선 전역 스타일 및 디자인 시스템
server/                 tRPC 라우터, DB 헬퍼, 소비자 API
shared/                 타입, 계약, 이벤트, 공통 상수
drizzle/                스키마 및 SQL 마이그레이션
docs/                   관리자 대시보드 연동 문서
scripts/                반복 작업 및 데이터 보조 스크립트
```

## 관리자 대시보드 연동 참고

- `docs/dashboard-integration.md`
- `docs/integration-contract.md`
- `shared/dashboard-contract.ts`
- `shared/integration-contract.ts`
- `shared/commerce-events.ts`
- `server/consumer-api.ts`
- `server/integration-router.ts`

## 주요 기능 영역

- 쿠폰 피드, 쿠폰함, 즐겨찾기, 사용·예약 흐름
- 체험단 신청 및 이력 관리
- 동네모임 가입, 내 모임, 채팅방, 일정 생성
- 채팅 기록 서버 복원 및 200개 단위 무한 스크롤
- 채팅 메시지 수정·삭제, 방별 닉네임, 나가기·탈퇴하기
- 영업 파트너 신청, 추천인 4자리 코드, 정산 정보
- 월 10,000원 정기구독 및 결제 관리 화면
- 대시보드용 소비자 계약·이벤트·공유 쿠폰 연동

## 환경변수

환경변수 파일과 실제 키는 보안상 저장소나 압축본에 포함하지 않습니다. 프로젝트 런타임에서 다음 값을 주입해야 합니다.

- `DATABASE_URL`
- `JWT_SECRET`
- `VITE_APP_ID`
- `OAUTH_SERVER_URL`
- `VITE_OAUTH_PORTAL_URL`
- `OWNER_OPEN_ID`
- `OWNER_NAME`
- `BUILT_IN_FORGE_API_URL`
- `BUILT_IN_FORGE_API_KEY`
- `VITE_FRONTEND_FORGE_API_URL`
- `VITE_FRONTEND_FORGE_API_KEY`
- `IDENTITY_HASH_SECRET` (CI·DI 해시용 별도 비밀값, 없으면 `JWT_SECRET` fallback)
- `IDENTITY_TEST_MODE` (다날 연결 전 미리보기는 `true`, 운영은 `false`)
- `PORTONE_STORE_ID` (포트원 본인인증 채널 연결 후 등록)
- `DANAL_CPID` (다날 본인인증 계약·CPID 발급 후 등록)

## 의존성 잠금 파일

이 프로젝트는 npm이 아니라 **pnpm**을 사용하므로 `pnpm-lock.yaml`이 정식 의존성 잠금 파일입니다. 프로젝트에는 `package-lock.json`이 존재하지 않아 생성하지 않았습니다.

## 포함·제외 기준

포함:

- 프론트엔드·서버·공통 소스
- 스타일, 설정, 테스트, 스키마, 마이그레이션
- 대시보드 연동 계약과 문서
- `package.json`, `pnpm-lock.yaml`

보안·재현성·용량을 위해 제외:

- `.env*` 및 비밀 키
- `node_modules/`
- `dist/` 등 빌드 산출물
- `.git/` 저장소 내부 메타데이터
- Manus 세션 로그와 브라우저 기록

압축본은 소스 기반 재현용이며, 설치 후 `pnpm install`로 의존성을 복원할 수 있습니다.

## 상용 운영 전환

기본 결제 provider는 `MOCK`이며 로컬에서 결제 신청·테스트 승인·구독 상태 저장 흐름을 검증합니다. 실제 PG로 전환할 때는 코드를 다시 작성하지 않고 서버 환경변수만 설정합니다.

### 다날 휴대폰 본인인증 사전 준비

다날 연결 전에도 휴대폰 번호 변경 화면에서 필수 동의, 본인인증 요청 상태, 제공기관, 연령대·미성년자 정책값, 중복가입 방지용 CI·DI 해시 저장 구조를 사용할 수 있습니다. 관련 테이블은 `identityVerifications`, `identityConsents`이며 API는 `integration.startIdentityVerification`, `integration.getMyIdentity`입니다. 현재 미리보기의 `123456` 인증번호는 테스트 전용이고, 운영에서는 포트원 결과를 서버에서 검증한 뒤에만 `VERIFIED`로 전환해야 합니다. 자세한 전환 절차는 `IDENTITY_VERIFICATION_PREP.md`를 참고합니다.

다날·포트원 계약 후에는 CPID, 본인인증 채널, 운영 URL, 개인정보처리방침 URL을 등록하고 실제 SDK/API 호출과 서버 결과 조회를 연결합니다. 전화번호·통신사·내외국인 정보는 별도 수집 승인이 필요한 항목이므로 승인된 항목만 저장합니다.

- `PAYMENT_PROVIDER`: `TOSS` 또는 `PORTONE`
- `PAYMENT_TEST_MODE`: 운영에서는 `false`
- `PAYMENT_CLIENT_KEY`: PG 공개 클라이언트 키
- `PAYMENT_WEBHOOK_SECRET`: PG 웹훅 서명 검증용 서버 비밀키

운영 결제 웹훅은 `POST /api/payments/webhook`으로 보내며, `x-payment-signature` 또는 `x-webhook-signature` 헤더를 사용합니다. 성공 상태와 `eventId`, `clientUserId`, `periodEnd`를 전달하면 구독 상태와 결제 상태가 함께 갱신됩니다.

운영 점검용 `GET /api/health`와 비밀값을 노출하지 않는 `GET /api/config`도 제공합니다. 운영 환경에서는 테스트 승인 mutation이 차단되고, 인증된 서버 사용자 ID를 우선 사용합니다. DB가 없는 개발 미리보기에서만 기존 fallback 식별자를 허용합니다.
