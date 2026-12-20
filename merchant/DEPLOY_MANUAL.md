# 팅커벨 소비자 웹 외부 상용 배포 매뉴얼

## 먼저 확인할 점

이 패키지는 **실제 외부 서버에 배포할 수 있는 소스와 정적 빌드**를 포함합니다. 다만 다날·포트원·실제 PG 키, 실제 DB 비밀번호, OAuth 운영 비밀값은 보안상 포함하지 않았습니다. 외부 서버의 비밀 저장소에 직접 등록해야 합니다.

현재 `PAYMENT_PROVIDER=mock`은 테스트 결제용입니다. 실제 결제·휴대폰 본인인증을 시작하기 전에는 운영 PG 계약값과 웹훅 검증값을 등록하고 운영 어댑터를 별도로 활성화해야 합니다.

## 권장 환경

- Ubuntu 22.04/24.04
- Node.js 22 LTS
- npm 10 이상 또는 pnpm 10
- Nginx 1.24 이상
- MySQL/TiDB 호환 DB
- TLS 인증서(운영 도메인)

## 1. 파일 업로드와 Node 설치

```bash
sudo apt update
sudo apt install -y nginx git curl
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node --version
npm --version
```

압축 파일을 서버에 업로드한 뒤 압축을 풉니다.

```bash
sudo mkdir -p /var/www/tinkerbell
sudo unzip tinkerbell-consumer-production-deploy.zip -d /var/www/tinkerbell
cd /var/www/tinkerbell/tinkerbell-consumer-production-deploy
```

## 2. 환경변수 등록

`.env.example`을 기준으로 서버의 비밀 저장소 또는 배포 프로세스에 값을 등록합니다.

```bash
cp .env.example .env
nano .env
```

실제 운영에서는 `.env`를 Git에 커밋하지 말고, systemd EnvironmentFile·Docker secret·호스팅 비밀변수 기능을 사용합니다.

최소한 다음 항목을 실제 값으로 바꿔야 합니다.

```env
DATABASE_URL=mysql://...
JWT_SECRET=긴_랜덤_문자열
VITE_DANGAM_API_URL=https://api.example.com
VITE_APP_ENV=production
```

## 3. 의존성 설치

이 프로젝트는 원본에 `pnpm-lock.yaml`이 포함되어 있으므로 pnpm 설치가 재현성 측면에서 권장됩니다.

```bash
corepack enable
corepack prepare pnpm@10.4.1 --activate
pnpm install --frozen-lockfile
```

npm만 사용하는 서버라면 다음도 가능합니다.

```bash
npm install
```

이미 포함된 `dist/`만 실행하는 운영 서버에서는 개발 의존성을 제외하고 설치할 수 있습니다.

```bash
npm install --production
```

서버에서 다시 `npm run build`를 실행하려면 Vite·TypeScript가 필요하므로 일반 `npm install` 또는 `pnpm install --frozen-lockfile`을 사용합니다.

## 4. 타입 검사와 상용 빌드

```bash
pnpm check
pnpm build
```

또는 npm을 사용하는 경우:

```bash
npm run check
npm run build
```

완료 후 정적 파일은 다음에 생성됩니다.

```text
dist/public/
```

정적 호스팅만 사용할 때는 `dist/public/`의 내용을 Nginx, Apache, S3, Cloudflare Pages 또는 Vercel에 업로드합니다.

## 5-A. Nginx 정적 배포

```bash
sudo mkdir -p /var/www/tinkerbell/dist
sudo cp -a dist/public/. /var/www/tinkerbell/dist/public/
sudo cp deploy/nginx/tinkerbell.conf /etc/nginx/sites-available/tinkerbell
sudo ln -sfn /etc/nginx/sites-available/tinkerbell /etc/nginx/sites-enabled/tinkerbell
sudo nginx -t
sudo systemctl reload nginx
```

설정 파일의 `server_name`과 `root`를 실제 도메인에 맞게 바꿉니다. HTTPS는 Certbot 등으로 발급합니다.

## 5-B. Node 서버 실행

이 프로젝트는 정적 Vite 파일뿐 아니라 API·tRPC·웹훅을 포함할 수 있으므로, 서버 API가 필요한 경우 Node 서버를 실행해야 합니다.

```bash
pnpm build
NODE_ENV=production pnpm start
```

권장 systemd 예시:

```ini
[Unit]
Description=Tinkerbell Consumer Web
After=network.target

[Service]
WorkingDirectory=/var/www/tinkerbell/tinkerbell-consumer-production-deploy
EnvironmentFile=/var/www/tinkerbell/tinkerbell-consumer-production-deploy/.env
Environment=NODE_ENV=production
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=5
User=www-data

[Install]
WantedBy=multi-user.target
```

저장 후:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now tinkerbell
sudo systemctl status tinkerbell
```

Nginx에서 `/api/`를 `127.0.0.1:3000`으로 프록시하고, 나머지는 `dist/public`으로 서비스합니다. 제공된 `deploy/nginx/tinkerbell.conf`를 기준으로 설정합니다.

## 6. 외부 연동 확인

```bash
curl -i https://example.com/
curl -i https://example.com/api/health
```

브라우저에서 다음을 확인합니다.

1. 홈 화면 표시
2. 새로고침 후 SPA 페이지 유지
3. 모바일 화면 표시
4. 쿠폰 조회·쿠폰함·예약 흐름
5. 채팅방 재진입 후 메시지 유지
6. 관리자·사업자 API의 동일 테스트 DB 반영
7. HTTPS 쿠키와 CORS

## 7. 운영 전환 체크리스트

- Mock PG를 실제 PG 어댑터로 교체
- PG 웹훅 서명 검증 활성화
- 다날 본인인증 결과를 서버에서 검증
- 운영 DB 백업과 마이그레이션 실행
- 서버 로그·오류 모니터링 설정
- 관리자 계정 MFA와 최소 권한 적용
- 파일 업로드 MIME·용량·악성 파일 검사 적용
- `API_DEV_FALLBACK=false` 설정
- 실제 도메인 TLS 적용
- `.env`, DB 비밀번호, JWT secret을 ZIP·Git·브라우저에 노출하지 않기
