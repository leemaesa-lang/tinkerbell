# 새 작업 시작 안내 — 팅커벨 통합 Preview

## 1. 올바른 프로젝트 선택

새 작업은 독립 `사업자 앱` 프로젝트가 아니라 기존 **팅커벨 운영 대시보드** 통합 프로젝트에서 시작하세요. 통합 프로젝트의 작업 루트는 `tinkops`이며, 올바른 소스에는 아래 세 경로가 함께 있어야 합니다.

- `tinkops/packages/region-picker/`
- `partner/client/src/Home.tsx`
- `consumer/client/src/pages/Home.tsx`

새 작업에서 사업자 앱만 체크아웃되어 있고 `@tinkerbell/region-picker`가 없으면, 아직 잘못된 프로젝트/작업공간을 연 것입니다. 그 상태에서 사업자 앱만 빌드해도 통합 403 문제는 검증되지 않습니다.

## 2. 첨부할 파일

먼저 [tinkops-region-integration-handoff-2026-10-17.zip](</home/ubuntu/tinkops/tinkops-region-integration-handoff-2026-10-17.zip>)을 첨부하세요. 이 ZIP에는 공통 패키지와 현재 수정된 파일의 사본이 들어 있습니다. 새 작업이 별도 환경이라면 **원래 소비자 앱과 사업자 앱의 전체 소스 ZIP도 함께 첨부**하세요. 인수인계 ZIP은 두 전체 앱을 포함하는 완전한 앱 배포본은 아닙니다.

`HANDOFF-2026-10-17.md`도 함께 첨부하면 현재 오류, 검사 상태, 재개 순서를 빠르게 확인할 수 있습니다. 프로젝트 초기 모델 선택이 뜨면 실제 화면의 기본 권장 모델 카드를 선택하세요. 선택 단계를 강제로 우회하지 마세요.

## 3. 새 작업에 복사해 넣을 지시문

```text
첨부한 인수인계 문서와 ZIP을 먼저 확인하세요. 기존 “팅커벨 운영 대시보드” 통합 작업을 이어서 진행합니다. 독립 사업자 앱만 대상으로 작업하거나 새로운 별도 앱을 초기화하지 마세요. 원본 앱 ZIP을 첨부했다면 해당 소스와 인수인계 ZIP의 파일을 기존 내용과 비교해 병합하고, 사용자 파일을 무조건 덮어쓰지 마세요.

먼저 올바른 작업공간인지 확인하세요. 작업공간에 tinkops/packages/region-picker, partner/client/src/Home.tsx, consumer/client/src/pages/Home.tsx가 함께 없으면 코드를 수정하지 말고, 통합 프로젝트가 아닌 이유와 올바른 프로젝트를 연결하는 방법을 알려 주세요.

올바른 통합 작업공간이면 다음을 수정하세요.
1. 사업자 shared/regions.ts가 UI/CSS를 포함한 패키지 root 대신 데이터 전용 @tinkerbell/region-picker/regions subpath를 참조하도록 해 Node 개발 서버가 CSS를 import하지 않게 하세요.
2. 사업자 vite.config.ts의 server.fs.allow에 앱의 client 루트와 공유 패키지 경로를 모두 허용해 403을 해결하세요.
3. 공통 코드·검색·선택 규칙을 유지하세요. 역삼1동 공식 코드 1168064000이 사업자 타깃과 소비자 동네 필터에서 정확히 일치해야 합니다. 지역 이름만으로 임의 추측 매칭하지 마세요.

실제 검사를 실행하세요.
- 사업자 앱: pnpm check, pnpm test, pnpm build
- 소비자 앱: pnpm check, pnpm test, pnpm build
- Tinkops 중앙 브리지: pnpm check, pnpm test, pnpm test:bridge, pnpm build
- Preview 3000·3001·3002의 실제 HTTP 응답 및 단일 3탭 workspace(소비자·사업자·관리자)를 확인하세요. 새 창을 열지 마세요.

실패하면 원인을 수정하고 관련 검사를 다시 실행하세요. 실행하지 않은 빌드/테스트를 통과했다고 보고하지 마세요. 결과와 오류를 구분해 기록하고, 완료된 작업만 TODO에 표시하세요. 프로젝트의 기존 Knowledge 규칙(‘사장님 가입 및 신규 매장 등록’, ‘사장님 모드 FAQ’)은 삭제하거나 무관하게 수정하지 마세요.
```

## 현재 상태를 과장하지 말 것

이 인수인계 작성 시점에는 Tinkops의 중간 타입검사와 공유 지역 테스트 일부가 통과했지만, 최종 전체 테스트·프로덕션 빌드는 다시 실행되지 않았습니다. 3000 관리자와 3001 소비자 응답은 확인됐고, 3002 사업자 탭은 Vite 파일 허용 목록 문제로 403입니다. 3탭 전체 Preview 정상 완료로 보고하지 마세요.
