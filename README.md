# 팅커벨 웹 모노레포

소비자 웹, 사업자 웹, 관리자 대시보드를 한 저장소에서 관리합니다. 프런트엔드는 Vercel에 각각 배포하고, 쿠폰 운영 API는 단일 Node 서버와 MariaDB 10.11을 공유하도록 구성했습니다.

## 앱 위치

| 앱 | 프런트엔드 소스 | Vercel Root Directory |
|---|---|---|
| 관리자 대시보드 | 루트 `client/`와 루트 Vite 설정 | `.` |
| 소비자 웹 | `consumer/client/` | `consumer` |
| 사업자 웹 | `merchant/client/` | `merchant` |

세 앱은 동일한 저장소를 사용하되 각각 Vercel 프로젝트로 빌드할 수 있습니다. 첫 GitHub 업로드와 Vercel 연결은 [첫 업로드 안내](GITHUB-VERCEL-START-HERE.md)를 참고하세요.

## 통합된 운영 API 범위

운영 API 기준 주소는 `https://api.tkb.ai.kr`입니다. Admin/Merchant는 `/api/trpc`, Consumer는 `/api/v1` 경로를 사용하고, 세 웹의 Vercel 설정은 이 API 주소로 요청을 전달하도록 준비되어 있습니다. 현재 통합 구현 범위는 쿠폰의 공유 흐름입니다.

- 사업자 쿠폰 발행 → 관리자 승인(19세 전용 또는 본사 부담 무료 발행만 심사) → 소비자 노출·다운로드 → 사업자 사용 처리.
- 소비자 보유 쿠폰과 사용 이력은 사업자 쿠폰 테이블의 claim/redemption에 공유 저장됩니다.
- 일반 쿠폰 발급 가능 슬롯은 `max(0, quantity × distributionMultiplier − issuedCount)`이며, 구독 무료 쿠폰은 multiplier를 적용하지 않고 `max(0, quantity − issuedCount)`로 계산합니다. 성공한 다운로드 claim에서만 감소합니다. 매장 redemption이 다시 차감하거나 기존 보유 쿠폰을 자동 종료하지 않습니다.
- 실제 테이블 `business_store_subscriptions`의 활성 기간은 신규 노출·신규 다운로드를 제어합니다. 구독 종료는 이미 받은 쿠폰을 숨기거나 회수하지 않으며, 보유 쿠폰은 쿠폰 자체 유효기간까지 유지됩니다.
- 관리자 심사·구독 관리 API는 실제 `role=admin`을 확인하며, 전화번호·PIN 등 민감 원문을 공개 응답에 포함하지 않도록 구성했습니다.
- 구독 혜택 무료 쿠폰(5,000원 이하·월 50건 한도)은 본사 부담 무료 발행과 별도 정책이며, multiplier를 적용하지 않고 매장별 당월 `quantity` 합계를 50건 이하로 제한합니다. 조회와 삽입은 매장별 잠금 트랜잭션 안에서 이뤄져 동시 요청으로 한도를 우회하지 않습니다. 일반 할인 쿠폰(100% 할인 포함)도 본사 부담 무료 발행 모드가 아니면 자동으로 심사 대기에 들어가지 않습니다.

회원·결제·정산·광고·커뮤니티·CS 등 다른 운영 모듈이 외부 DB까지 모두 연결됐다고 간주하면 안 됩니다. 현재 실제 DB 연동 범위는 코드와 각 API 구현에 한정해 확인해야 합니다. 운영에는 저장소 루트 Dockerfile의 통합 API만 배포하며, `consumer/server/index.ts`나 `merchant/server/index.ts`를 별도 production API로 띄우지 마세요.

## 외부 운영 서버 준비 상태

`deploy/mariadb/migrations/0000_unified_base.sql`은 **54개 테이블을 만드는 빈 MariaDB 10.11 전용 DB 기준 스키마**입니다. 구형 Consumer 전용 `consumerCoupons`·`consumerUserCoupons` 중복 테이블은 만들지 않으며, 이 파일은 테이블 구조만 포함하고 샘플 고객·사업자·쿠폰 데이터는 넣지 않습니다. 마이그레이션은 아직 실제 DB에 적용하지 않았습니다. DB 서버, 운영 API, DNS, TLS, WEB→WAS 3000 포트, Vercel 실도메인 연동은 완료된 것으로 주장하지 않습니다.

현재 외부 서버에는 앱을 자동 배포하지 않았습니다. API 코드가 준비된 것과 `api.tkb.ai.kr`가 인터넷에서 동작하는 것은 다릅니다. 실행 절차는 [외부 MariaDB·API 배포 가이드](deploy/mariadb/README.ko.md), ZIP 파일 구성과 검증 상태는 [최종 전달 안내](docs/FINAL-HANDOFF.ko.md)를 확인하세요. `pnpm db:migrate:external`은 `MIGRATION_EXPECTED_DATABASE`와 DSN의 DB 이름이 일치하고 초기 DB가 비어 있을 때만 baseline을 시작합니다. 기존 Drizzle 스키마의 후속 migration은 백업·대상 확인 후에만 별도 확인 플래그를 켜야 합니다.

## 개발 및 검증

루트에서 `pnpm install --frozen-lockfile`, `pnpm dev`, `pnpm check`, `pnpm test`를 사용할 수 있습니다. Preview용 Mock API는 개발 전용이고, 운영 모드에서 DB 연결 실패를 Mock 데이터로 대신하지 않습니다. 변경 이후 검증 결과 및 남은 외부 서버 차단 사항은 배포 가이드와 작업 안내에서 구분해 기록합니다.
