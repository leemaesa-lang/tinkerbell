# 팅커벨 3개 앱 단일 VPS 이전 안내

이 문서는 Consumer(`tkb.ai.kr`), Merchant(`biz.tkb.ai.kr`), Dashboard(`km.tkb.ai.kr`)와 통합 API·MariaDB를 승인된 단일 Ubuntu VPS로 이전하기 위한 운영 안내입니다. 기존 앱/DB 데이터를 유지하며, 새 서버에서 staging seed·데모 계정·무인증 우회·스키마 초기화는 실행하지 않습니다.

## 경로와 트래픽

- Consumer 정적 파일: `/var/www/tinkerbell/consumer`
- Merchant 정적 파일: `/var/www/tinkerbell/merchant/business`
- Dashboard 정적 파일: `/var/www/tinkerbell/dashboard`
- 통합 API: `/srv/tinkerbell/dist/index.js`, `127.0.0.1:3000`, systemd `tinkerbell-api`
- MariaDB: 동일 VPS의 `127.0.0.1:3306`만 사용하며 외부 인터페이스에 공개하지 않습니다.
- 세 앱의 `/api/*` 요청은 해당 앱 도메인의 Nginx를 거쳐 동일한 API·DB로 전달합니다.

## 이전 원칙

1. 원본 서버의 기존 API 환경 설정에서 지정된 DB 전체를 논리 덤프하고, 파일·체크섬·DB 환경 설정을 검증된 SFTP 전용 계정으로 신규 VPS에 전송합니다. 원본 서버와 DNS는 신규 서버 검증 전까지 계속 유지합니다.
2. 신규 VPS에는 MariaDB 10.11을 설치합니다. MariaDB 10.11은 공식 저장소에서 지원되는 Community Server 계열입니다. 기존 덤프를 복원하며, 새 기준 스키마 SQL이나 Drizzle migration runner를 실행해 기존 DB 위에 테이블을 만들거나 데이터를 덮어쓰지 않습니다.
3. 대상 DB가 비어 있고 전체 덤프의 SHA-256·압축 무결성·DB 이름·테이블 수가 확인된 경우에만 복원합니다. 복원은 추가 작업이며 기존 대상 데이터베이스/파일을 삭제하는 방식으로 하지 않습니다.
4. `/etc/tinkerbell/api.env`는 root 소유의 권한 600으로 보관합니다. `DATABASE_URL`만 새 로컬 MariaDB 접속으로 맞추고 그 밖의 기존 서버 인증/암호화 설정은 비밀값을 채팅에 출력하지 않은 채 보존합니다. 실제 PG 결제 호출은 이전 검증에 포함하지 않습니다.
5. 앱/API 파일 설치 전 현재 대상 파일과 Nginx 설정을 날짜 포함 경로로 백업합니다. 새 파일 검증과 `nginx -t` 또는 API health가 실패하면 기존 디렉터리·설정·서비스로 되돌립니다.
6. 우선 새 VPS 내부에서 Host 헤더와 loopback preview 경로로 정적 파일, API health, DB 읽기 연결을 검사합니다. 기존 운영 DB에 쓰기 테스트를 하지 않습니다. DNS를 전환하기 전까지 원본을 유지하고, 검증 완료 후 별도 도메인/TLS 절차를 거칩니다.

## 대상 앱 빌드

프로젝트 루트의 `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm build`와 각 앱 정적 빌드로 ZIP의 `www/`와 `source/`를 만들었습니다. ZIP의 `checksums.sha256`를 먼저 검증하고, 세 정적 앱 파일은 각각 위 경로에 설치합니다. Business PWA는 `/manifest.json`을 사용하고 아이콘 이름은 `팅커벨 사장님`입니다.

## 보안 및 리뷰

브라우저 `localStorage` 가짜 사용자/토큰을 이용한 인증 우회는 사용하지 않습니다. 계정·권한은 기존 서버 인증과 API 권한검사를 따릅니다. 별도 PG 리뷰 계정은 서버가 발급한 실제 읽기 전용 권한으로만 운영하며, 계정이 확인되지 않으면 무인증으로 대체하지 않습니다. 이전 검증은 health·정적 에셋·읽기 전용 API 및 DB 연결로 제한하고, 실제 쿠폰 발행·결제·정산을 생성하지 않습니다.

## 도메인 전환과 롤백

`tkb.ai.kr`, `biz.tkb.ai.kr`, `km.tkb.ai.kr`의 DNS는 서버 내부 검증만으로 변경하지 않습니다. TLS 인증서는 세 호스트를 포함하도록 발급하고 Nginx 설정 검증을 통과한 뒤 적용합니다. 최종 전환 전 원본 데이터 변경을 멈추고 마지막 일관 백업을 준비합니다. 장애 시 DNS를 원본으로 돌리고 신규 API/DB와 파일을 보존한 상태로 원인을 조사합니다. 신규 DB를 지우거나 원본 데이터를 덮어쓰지 않습니다.
