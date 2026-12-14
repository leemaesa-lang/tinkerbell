# 검증 및 패키지 보안 점검 결과

대상은 Git 커밋 `4a2952682cdf7ddf89ff8c2b58dfcba8431ea958`이며, 이 커밋의 추적 파일을 별도 임시 디렉터리에 추출해 검증했습니다. 원본 `/home/ubuntu/tinkerbiz` 작업 트리는 수정하지 않았습니다. 인증 비밀·DB URL·SMS/API 토큰을 검증 환경에서 unset해 실행했으며, DB 접속이나 migration 명령은 실행하지 않았습니다.

## 빌드·테스트

| 명령 | 결과 |
|---|---|
| `pnpm check` | 통과 |
| `pnpm test` | 통과, 4개 파일·23개 테스트 |
| `pnpm build` | 통과, Vite client와 Express 서버 bundle 생성 |

`vitest.config.ts`가 packages 디렉터리의 테스트를 기본 include에 넣지 않아 `packages/region-picker/src/regions.test.ts`는 위 23개 테스트에 포함되지 않습니다. 이 테스트는 별도 실행 결과로 집계하지 않았습니다. 빌드/테스트 통과는 운영 DB, 중앙 대시보드, 소비자 앱, 3002 통합 Preview, 실제 결제/문자·알림톡 서비스가 동작함을 의미하지 않습니다.

## ZIP 생성 전 비밀정보 제외

압축은 `git archive HEAD`로 커밋된 파일을 기준으로 만들고, 아래를 배제했습니다.

- 실제 `.env`, `.env.production` 또는 예제 접미사 없는 `.env.*` 파일.
- `node_modules`, `.git`, `dist`, build/cache/coverage/logs, 임시 파일.
- DB 덤프·로컬 DB 파일, 개인 사용자 파일·업로드 자료·실제 고객 이미지/문서.
- 원격 DB나 managed storage의 내용은 접근하거나 포함하지 않았습니다.

`.env.example`과 `.env.production.example`은 복사본 안에서 모든 `KEY=value`의 value를 빈 문자열로 바꾼 템플릿으로 교체했습니다. 변수명 및 설명만 들어갑니다. 이 작업은 ZIP용 임시 복사본에만 적용되고 원본 프로젝트의 템플릿은 변경되지 않습니다.

소스·테스트·문서의 이메일/전화번호/credential 유사 패턴을 탐지해 위치만 분류했고 실제 사용자 데이터는 발견하지 못했습니다. 발견된 연락처 형식은 기획 예시 또는 테스트 placeholder이며, 출력/이 ZIP에서 credential로 재사용하지 않았습니다. `TODO.md`와 UI mock에는 가상 사업자·매장 예시 정보가 있으므로 실제 고객 데이터로 사용하면 안 됩니다. 이 점검은 알려진 정형 패턴에 대한 점검이며 임의의 비밀값 부재를 절대 보증하지 않습니다.

`server/_core/sdk.ts`에는 서버 환경변수 이름을 읽는 코드만 들어 있습니다. zip에는 코드가 포함될 수 있으나 실제 런타임 값·토큰은 없습니다. `.gitignore`의 특정 `.env` 규칙만 신뢰하지 않고 최종 패키지 파일 목록에서 환경 파일을 별도로 검사했습니다.

## 앱·서비스 연결 미확인 항목

- 독립 관리자 대시보드 프런트엔드와 전용 관리자 mock app.
- 별도 HTTP Mock API 서버 및 server seed fixture.
- 실제 OpenAPI `/v1` REST server handler와 중앙 API 배포.
- 소비자 공개 매장/쿠폰 목록·상세 및 소비자 내 쿠폰 목록 API.
- PG/다날·실제 SMS/알림톡·1회 사용료 차감·정기구독 결제·파트너 수당 정산 연결.
- 사업자 가입 UI가 계정 생성 server mutation에 연결된 end-to-end 흐름.

상세 차이는 `BUSINESS_IMPLEMENTATION_STATUS.md`와 `API_CONTRACT_REFERENCE.md`를 확인하세요.
