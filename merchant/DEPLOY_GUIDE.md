# Tinkerbell 사업자앱 클라우드 배포 가이드

이 가이드는 Ubuntu 클라우드 서버에서 현재 Express/tRPC 백엔드를 **PM2**로 구동하는 방법입니다. 권장 런타임은 Node.js 22, pnpm 10.18, MySQL 호환 데이터베이스입니다. 배포 패키지에는 `dist/` 빌드 결과도 포함하지만, 서버에서 다시 빌드하는 절차를 기본으로 안내합니다.

## 배포 전 필수 확인

이 앱은 Manus 연동을 전제로 작성된 부분이 있습니다. 외부 클라우드로 파일만 복사한다고 연동 자격증명이 생기지는 않습니다.

- 현재 로그인 구현은 **Manus OAuth 세션**입니다. Danal 휴대폰 본인인증/사업자 가입 연동은 이 배포 묶음에서 구현되지 않았습니다.
- 매장 미디어 저장 및 서명 URL은 `MANUS_API_URL`과 `MANUS_API_KEY`를 사용하는 Manus 관리형 스토리지에 의존합니다. 독립 클라우드에서 유효한 허가된 자격증명을 제공할 수 없다면 별도 객체 스토리지 어댑터 구현이 필요합니다.
- PG/다날 결제·정산은 연결되어 있지 않습니다. SMS/알림톡은 실제 발송 어댑터가 구성되기 전까지 `mock` 상태이며 실제 문자를 보내지 않습니다.
- OAuth 제공자에 운영 도메인의 callback URL `https://앱도메인/api/oauth/callback`을 등록해야 합니다. 이 앱은 세션 cookie에 `HttpOnly; SameSite=None; Secure`를 사용하므로 **HTTPS가 필수**입니다.

## 1. 서버 및 도메인 준비

1. Ubuntu 22.04/24.04 서버와 외부에서 접근 가능한 도메인을 준비합니다.
2. DNS A/AAAA 레코드를 서버 또는 로드밸런서에 지정하고 TLS 인증서를 구성합니다.
3. Node.js 22를 설치하고 확인합니다.

```bash
node --version   # v22.x
corepack enable
corepack prepare pnpm@10.18.0 --activate
sudo npm install --global pm2
```

운영 프로세스는 root 대신 전용 Linux 서비스 계정으로 실행하고, 앱 디렉터리와 `.env.production`을 해당 계정만 읽을 수 있게 제한하세요.

## 2. 소스와 의존성 설치

ZIP을 서버의 원하는 릴리스 디렉터리에 풀고 프로젝트 루트로 이동합니다.

```bash
unzip tinkerbell-partner-production.zip -d /opt/tinkerbell-partner
cd /opt/tinkerbell-partner
pnpm install --frozen-lockfile
```

## 3. 비밀 환경값 설정

```bash
cp .env.production.example .env.production
chmod 600 .env.production
nano .env.production
```

`DATABASE_URL`, `MANUS_PROJECT_ID`, `MANUS_JWT_SECRET`, `MANUS_OAUTH_API_URL`, `MANUS_OAUTH_PORTAL_URL`, `MANUS_API_URL`, `MANUS_API_KEY`, `TINKERBELL_DATA_ENCRYPTION_KEY`를 사용할 실제 운영 환경에 맞게 입력합니다. 외부 쿠폰 API를 사용하는 경우 `VITE_API_BASE_URL`은 빌드 시 브라우저에 공개되므로 HTTPS 주소만 넣고, `VITE_API_MOCK_FALLBACK=false`를 유지하세요. SMS 키와 `API_SERVICE_TOKEN` 같은 비밀값은 `VITE_` 접두사를 붙이지 마세요.

암호화 키는 최초 배포 때 생성해 안전한 비밀 저장소와 암호화 백업에 보관합니다. 예: `openssl rand -hex 32`. `TINKERBELL_DATA_ENCRYPTION_KEY`를 바꾸면 기존 PII 암호문을 복호화하지 못할 수 있으므로, 데이터 복호화 계획 없이 회전시키지 마세요. `MANUS_JWT_SECRET`도 모든 앱 인스턴스에서 동일하게 유지해야 하며 변경 시 기존 세션이 무효화될 수 있습니다.

## 4. 데이터베이스 migration과 빌드

운영 DB 백업과 네트워크/TLS 설정을 먼저 확인합니다. 개발용 또는 다른 서비스의 운영 DB URL을 재사용하지 마세요.

```bash
# .env.production을 drizzle-kit에도 안전하게 읽히도록 dotenv preload를 사용합니다.
DOTENV_CONFIG_PATH=.env.production NODE_OPTIONS="--require dotenv/config" pnpm db:migrate
pnpm check
pnpm test
pnpm build
```

새 스키마 변경이 생긴 경우에도 `db:push` 대신 저장소에 검토·보관된 migration을 `pnpm db:migrate`로 적용합니다. 이미 데이터가 있는 DB에는 사전 백업과 migration SQL 검토가 필요합니다.

## 5. PM2 기동 및 재부팅 자동 시작

프로젝트 루트에서 PM2를 production 환경으로 기동합니다. `ecosystem.config.cjs`는 dotenv가 `.env.production`을 읽도록 하고 `dist/index.js`를 **fork 단일 인스턴스**로 실행합니다.

```bash
pm2 start ecosystem.config.cjs --env production
pm2 status
curl -fsS http://127.0.0.1:3000/api/health
pm2 logs tinkerbell-partner
```

Health 응답은 `{"status":"ok"}`여야 합니다. 서버 재부팅 후에도 시작되도록 다음 명령을 실행하세요.

```bash
pm2 startup
# 위 명령이 출력한 systemd 등록 명령을 그대로 실행
pm2 save
```

새 릴리스 배포 후에는 새 코드에서 `pnpm install --frozen-lockfile`, migration 검토/적용, `pnpm build`를 완료한 다음 다음 명령으로 프로세스를 갱신합니다.

```bash
pm2 restart tinkerbell-partner --update-env
pm2 status
curl -fsS http://127.0.0.1:3000/api/health
```

## 6. HTTPS reverse proxy 예시 (Nginx)

앱 서버는 `0.0.0.0`에 bind합니다. 따라서 클라우드 방화벽/보안 그룹에서 포트 3000의 공개 inbound를 차단하고, Nginx가 같은 서버의 `127.0.0.1:3000`으로만 proxy하도록 구성하세요. 443에는 유효한 TLS 인증서를 설정하고 OAuth callback과 cookie가 같은 공개 호스트를 사용하게 합니다.

```nginx
server {
    listen 443 ssl;
    server_name app.example.com;

    ssl_certificate     /etc/letsencrypt/live/app.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.example.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}
```

HTTP 80은 HTTPS로 redirect하고, 방화벽에서는 필요한 웹 포트와 제한된 운영 접근만 허용합니다. DNS·TLS·callback 등록이 완성된 뒤 `https://app.example.com/api/health`와 OAuth flow를 각각 확인하세요.

## 7. 운영 점검 및 제한

- 로그: `pm2 logs tinkerbell-partner`; 프로세스: `pm2 status`; 재시작: `pm2 restart tinkerbell-partner`.
- 실제 사용자 데이터가 들어오기 전에 DB 백업·복구 절차와 encryption-key 보관을 점검합니다.
- `.env.production`은 절대 Git, 공개 파일 저장소, ZIP에 포함하지 않습니다. 이 패키지에는 값이 비어 있는 `.env.production.example`만 포함됩니다.
- 외부 쿠폰 중앙 API, OAuth, 관리형 스토리지, 알림 발송은 각 서비스의 허가된 URL/자격증명이 실제 운영 도메인에서 유효해야 합니다. Mock 동작을 실제 결제·문자 발송으로 간주하지 마세요.
