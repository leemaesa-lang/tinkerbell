# Tinkerbell 사업자 앱 참고 패키지

이 ZIP은 2026-10-20 기준 커밋 `4a2952682cdf7ddf89ff8c2b58dfcba8431ea958`의 사업자앱 저장소를 바탕으로 만든 **참고용 분석 패키지**입니다. 원본 프로젝트 파일은 수정하지 않았습니다. 소비자앱이나 별도 통합 대시보드 소스와 합치거나 덮어쓰지 않았습니다.

## 포함 범위와 중요한 한계

이 패키지에는 React 사업자 웹앱, Express/tRPC/Drizzle 백엔드, 공유 `@tinkerbell/region-picker` 패키지, 외부 사업자 REST 클라이언트와 OpenAPI 계약 초안, 브라우저 localStorage mock, 테스트 및 기존 계획·TODO·배포 문서가 들어 있습니다.

저장소에 **별도 관리자 대시보드 프런트엔드 앱은 없습니다.** 사업자 인증을 검토하는 관리자 권한 서버 프로시저와 사업자 요약 조회 프로시저는 있으나, 그것을 대시보드 앱 전체 소스라고 부를 수 없습니다. **별도 HTTP Mock API 서버나 서버 seed fixture도 확인되지 않았습니다.** localStorage에 저장되는 두 브라우저 mock은 실제 HTTP 서버가 아닙니다.

OpenAPI의 `/v1/...` 경로는 외부 중앙 서버와 연동하기 위한 계약 초안이며, 이 저장소 Express 서버에 구현된 실제 REST endpoint가 아닙니다. 실제 사업자 앱의 서버 경로는 `/api/trpc` tRPC입니다. 소비자 전용 공개 매장/쿠폰 조회 API 및 DTO는 포함되어 있지 않고, 소비자 프로필과 보호된 쿠폰 claim mutation만 확인됩니다. 상세 구현 상태와 API 예시는 `BUSINESS_IMPLEMENTATION_STATUS.md`, `API_CONTRACT_REFERENCE.md`를 참고하세요.

이 패키지는 운영 배포물이나 DB 덤프가 아닙니다. 원격 DB·스토리지·PG·다날·실 SMS/알림톡 상태를 검사하거나 수정하지 않았습니다. 자격정보, 사용자 데이터, 운영 이미지·문서는 넣지 않았습니다. Drizzle SQL 파일은 애플리케이션의 스키마 migration 코드이며 운영 데이터 덤프가 아닙니다.

## 프로젝트 구조

- `client/`: React 19 + TypeScript 사업자 웹 UI, 디자인 자산, tRPC client, 외부 API client와 브라우저 mock adapter.
- `server/`: Express 진입점, 인증 및 tRPC router, 사업자 계정·매장·자산·쿠폰·예약·체험단·채팅·지원 로직.
- `shared/`: 서버/클라이언트 공통 타입, 행정구역 helper.
- `packages/region-picker/`: 행정구역 선택 UI 및 데이터 패키지.
- `drizzle/`: MySQL schema, migration과 migration metadata.
- `docs/`: 외부 OpenAPI 계약, API 설명, 이 참고 패키지의 구현 현황·API·검증 문서.
- `plan.md`, `TODO.md`, `UI_STANDARDS.md`: 커밋 시점의 기존 프로젝트 계획, 작업 기록, UI 기준. 원문 파일은 변경하지 않았습니다.

## 실행

필요 조건은 Node.js 22 및 pnpm 10.18 계열입니다. 의존성을 설치한 후:

```bash
pnpm install
pnpm check
pnpm test
pnpm build
```

개발 서버는 `pnpm dev`(Express + tRPC, 기본 포트 3000), 정적 UI만 확인할 때는 `pnpm dev:static`을 사용할 수 있습니다. `pnpm start`는 `pnpm build` 후 생성된 Express 서버를 실행하며 유효한 관리형 MySQL 및 인증·암호화 환경설정이 필요합니다. 실행 전 `.env.example` 또는 `.env.production.example`의 **변수 이름만** 확인하고, 각 환경의 비밀 저장소에서 값을 설정하세요. 빈 예제에 실제 값을 쓰거나 이 ZIP을 통해 credentials를 공유하지 마세요.

DB migration 적용은 별도 작업입니다. `pnpm db:migrate`는 설정된 DB에 쓰기를 수행할 수 있으므로 운영 DB에서 임의 실행하지 마세요. 이 ZIP 작업 중에는 DB 접속·migration 실행이 없었습니다.

## 브라우저 라우팅과 서버 endpoint

클라이언트는 `client/src/main.tsx`에서 `Home.tsx`를 렌더링합니다. 확인된 제품 UI는 한 개의 사업자 앱입니다. 사업자 탭/상세 화면의 많은 이동은 Home 컴포넌트의 로컬 화면 상태로 처리되어 각각 별도 URL route라는 뜻이 아닙니다.

Express 서버 경계는 `server/_core/index.ts` 및 `server/_core/oauth.ts`에 있습니다.

- `GET /api/health`: health 응답.
- `GET /api/platform/config.js`: 브라우저에 허용된 public runtime 설정.
- `GET /api/oauth/callback`: OAuth callback.
- `/api/trpc/*`: appRouter의 tRPC transport. tRPC procedure별 input/output은 서버 코드와 `API_CONTRACT_REFERENCE.md`를 확인하세요. Query는 tRPC query, mutation은 tRPC mutation입니다. 이는 각기 별도 `/v1/...` REST route가 있다는 뜻이 아닙니다.
- OAuth login 진입은 Manus platform helper로 처리됩니다. 임의의 별도 사업자 signup route는 확인되지 않았습니다.

## 검사 결과

커밋된 파일을 임시 디렉터리에 추출하여 실행했습니다. 원본 checkout은 clean이며 검증 작업으로 수정하지 않았습니다.

- `pnpm check`: 통과.
- `pnpm test`: 통과, 기본 Vitest 범위 4개 파일·23개 테스트.
- `pnpm build`: 통과; Vite 클라이언트 및 Express 서버 bundle 생성.
- 별도 `packages/region-picker/src/regions.test.ts`는 Vitest 기본 include 설정에 포함되지 않아 위 23개 테스트 수에 포함되지 않았습니다.

이 결과는 이번 패키징 시점의 임시 복사본 검사 결과입니다. 운영 DB 연동, 실제 사용자 로그인, 소비자앱 통합, 통합 Preview 3탭, 결제/알림 provider는 검증하지 않았습니다.
