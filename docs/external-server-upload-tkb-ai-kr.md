# 외부 Ubuntu 서버 업로드 안내 — 팅커벨 3개 앱

외부 서버 업로드 묶음은 [`deploy/external-server/README.ko.md`](../deploy/external-server/README.ko.md), Nginx 설정 예시, systemd 예시 및 `deploy/external-server/build-upload-bundle.sh`에서 관리합니다.

## 확정된 대상

- 서버: Ubuntu, 공인 IP `114.110.180.172` (SSH 포트 30022, 계정 ubuntu)
- Consumer 앱: `tkb.ai.kr` — 바로가기 이름 `팅커벨`
- Business Web: `biz.tkb.ai.kr` — 바로가기 이름 `팅커벨 오너`
- Admin Dashboard: `km.tkb.ai.kr`
- 웹 서버/리버스 프록시: Nginx
- 데이터베이스: 기존 서버 MariaDB

## 패키지 생성

프로젝트 루트에서 실행합니다.

```bash
bash deploy/external-server/build-upload-bundle.sh
```

생성 파일은 `deploy/external-server/tinkops-upload-bundle.zip`입니다. 포함되는 정적 빌드의 manifest 이름과 192/512/180 아이콘 참조를 생성 시 검증합니다. ZIP에는 소스와 배포 예제가 들어가며, `.env` 값, 비밀키, 인증서 개인키, 의존성 폴더, 개인 엑셀 파일은 넣지 않습니다.

## 적용 전제와 하지 않은 작업

이 문서와 생성기는 서버 연결·파일 업로드·Nginx reload·MariaDB 연결/변경·migration·DNS 변경·TLS 인증서 발급을 실행하지 않습니다. 친구 휴대폰의 설치 테스트는 세 도메인이 서버를 가리키고 신뢰된 HTTPS 인증서가 발급된 뒤에만 가능합니다.

또한 현재 외부 OAuth 대체 방식과 운영 DB 상태가 정해지지 않아, 외부 로그인/관리자 권한이 실제 작동한다고 보장하지 않습니다. 개발용 Mock API를 공용 인터넷에 노출하지 않습니다. DB가 기존 데이터를 포함하는지와 백업 여부를 확인하고 별도 승인을 받기 전에는 migration을 실행하지 않습니다. 비밀값은 ZIP·코드·채팅에 넣지 말고 서버의 전용 환경 파일 또는 비밀정보 저장소에서만 설정합니다.
