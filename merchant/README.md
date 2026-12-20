# 팅커벨 운영 대시보드

소비자 앱과 사업자 앱을 연결해 운영 현황, 앱 연동, 이벤트 큐, 매장·쿠폰·예약을 확인하는 중앙 Mock 운영 콘솔입니다. 대시보드의 REST, tRPC, SSE 어댑터와 화면은 하나의 서버 인메모리 저장소를 사용합니다.

## 실행과 확인

- `pnpm dev`: 로컬 개발 서버를 시작합니다 (`PORT` 기본값 3000).
- `pnpm check`: TypeScript 검사를 실행합니다.
- `pnpm test`: 프로젝트 Vitest 테스트를 실행합니다.
- `pnpm test:bridge`: 실행 중인 개발 서버에서 소비자 REST, 사업자 REST/tRPC, 예약 상태 동기화, SSE, route manifest를 왕복 검증합니다. 필요하면 `BRIDGE_ORIGIN`으로 테스트 주소를 지정합니다.
- `pnpm build` / `pnpm start`: 프로덕션 빌드와 실행을 수행합니다.

## 운영 주의

이 저장소는 외부 중앙 API가 없는 상태를 위한 **테스트 전용 Mock 브리지**입니다. 서버를 재시작하면 샘플 데이터로 초기화됩니다. 인증/관리자 권한을 제공하지 않으며, 실결제·문자·알림톡·정산·송금을 실행하지 않습니다. 실제 배포 앱을 연결할 때는 공개 URL 변수 설정과 앱 재빌드가 필요합니다.

연결 경로, 지원 범위 및 앱별 환경 변수는 [`docs/app-bridge-setup.md`](docs/app-bridge-setup.md)를 참고하세요.
