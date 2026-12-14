# 패키지 목록 및 기준

- 패키지 기준 커밋: `4a2952682cdf7ddf89ff8c2b58dfcba8431ea958` (`Integrate shared region picker package`, 2026-10-17).
- 내용: 전체 커밋된 사업자앱 소스, server tRPC/Drizzle, shared/region-picker, docs/OpenAPI, migration source, tests, plan/TODO/UI standards 및 deployment guides.
- 앱 수: 독립 React 사업자 앱 1개. 별도 admin dashboard app은 없음; 관리자 인증 심사·요약 API 코드는 포함.
- Mock: 브라우저 Home demo/localStorage 및 typed external API localMockAdapter; 별도 HTTP mock API server/seed fixture 없음.
- Consumer: consumer profile와 protected coupon claim procedure 일부만 존재. 소비자 공개 매장/쿠폰 read-only API/DTO 없음.
- 런타임 `.env.example`/`.env.production.example`: 변수명과 설명만 남기고 값은 모두 빈 값.
- 패키지 전용 안내는 `docs/REFERENCE_PACKAGE_README.md`, `docs/BUSINESS_IMPLEMENTATION_STATUS.md`, `docs/API_CONTRACT_REFERENCE.md`, `docs/VALIDATION_AND_SECURITY.md` 참고.
- `pnpm check`: PASS; `pnpm test`: PASS (기본 범위 4 files / 23 tests); `pnpm build`: PASS. region-picker test는 기본 Vitest include 밖.
- 패키징은 임시 디렉터리에서 수행. 원본 프로젝트 소스/DB/마이그레이션/포트/배포/remote storage를 변경하지 않음.

SHA-256, 압축 크기 및 파일 수는 ZIP 자체를 대상으로 최종 생성 후 별도 전달 메시지에 기록합니다.
