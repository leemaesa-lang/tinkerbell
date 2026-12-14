# 소비자 앱 PWA·카카오톡 선물 공유 배포

이 패키지는 소비자 웹의 정적 파일만 갱신합니다. 실시간 위치 감지, 카카오톡 인앱 브라우저 외부 열기, PWA 설치 배너와 카카오톡 쿠폰 공유를 포함합니다. 사업자 웹, 관리자 대시보드, API 서버 설정, MariaDB 스키마와 데이터는 변경하지 않습니다.

카카오 SDK는 공식 JavaScript SDK 2.8.4를 무결성 해시와 함께 불러옵니다. 사용자가 쿠폰 상세 화면에서 [카톡 선물하기]를 누르면 피드형 공유 화면이 열리고, 카드의 [선물 쿠폰 받기] 링크는 `https://tkb.ai.kr/?gift_coupon_id=...&gift=1` 형식으로 연결됩니다. 수신자가 링크를 열면 해당 서버 쿠폰의 상세 화면과 기존 쿠폰 받기 API 흐름을 보여줍니다. 이 동작은 보유 쿠폰을 발신자 계정에서 수신자 계정으로 이전하는 기능은 아닙니다. 매장의 발급 가능 수량과 대상 동네, 기간은 기존 서버 규칙을 따릅니다.

Android 카카오톡 인앱 브라우저에서는 기존 `openExternal` 전환을 시도하고, iOS에서는 Safari로 열도록 안내합니다. 앱 미설치 환경이나 SDK/공유 오류에서는 선물 링크를 클립보드에 복사하고 “선물 링크가 복사되었습니다” 토스트를 표시합니다. 선물 링크를 수신할 때의 PWA 설치 안내는 소비자 앱의 기존 배너 흐름을 사용합니다.

## 업로드 및 설치

1. WinSCP에서 `sobija.zip` 하나를 서버의 `/home/ubuntu/tinkerbell/sobija.zip`으로 업로드합니다. `sobija.zip.sha256`은 다운로드 파일의 무결성을 내 PC에서 확인할 때 사용하는 선택 파일이며, 서버 업로드와 설치에는 필요하지 않습니다.
2. 선택적으로 PC에서 ZIP과 체크섬 파일을 같은 폴더에 둔 뒤 `sha256sum -c sobija.zip.sha256`으로 다운로드 무결성을 확인할 수 있습니다.
3. PuTTY에서 다음 명령을 한 번에 복사해 실행합니다.

```bash
cd "$HOME/tinkerbell" && \
if test -s sobija.zip.sha256; then sha256sum -c sobija.zip.sha256; fi && \
unzip -p "$HOME/tinkerbell/sobija.zip" install-sobija.sh | \
bash -s -- "$HOME/tinkerbell/sobija.zip"
```

ZIP 내부의 `checksums.sha256`와 ZIP 무결성을 설치 스크립트가 검사합니다. 적용 전 API health와 Nginx 설정을 확인하며, 적용 후 공개 사이트가 새 패키지와 일치하지 않거나 health 확인이 실패하면 이전 소비자 웹으로 롤백합니다. 성공 시 `CONSUMER_UPDATE=OK`가 출력됩니다. 기존 웹을 교체하기 전에 `/var/www/tinkerbell/consumer.backup.<시각>` 타임스탬프 백업을 생성합니다.

카카오 Developers 앱의 JavaScript 플랫폼에 `https://tkb.ai.kr` 도메인이 등록되어 있어야 실제 카카오톡 공유 요청이 승인됩니다. 앱 키가 맞지 않거나 도메인이 등록되지 않은 경우에도 링크 복사 대체 동작은 사용할 수 있습니다.

## 검증 기준 및 공식 문서

공유 메시지는 Kakao `feed` 기본 템플릿과 `Kakao.Share.sendDefault`를 사용하며, 모바일 웹 링크와 웹 링크를 모두 같은 수신 URL로 설정합니다. SDK 초기화 후 `Kakao.isInitialized()`를 확인하고, 쿠폰 대표 이미지는 HTTPS 절대 URL로 설정합니다.

- [Kakao Talk Share JavaScript 문서](https://developers.kakao.com/docs/en/kakaotalk-share/js-link)
- [Kakao JavaScript SDK 시작하기](https://developers.kakao.com/docs/en/javascript/getting-started)
- [Kakao JavaScript SDK 버전 및 다운로드](https://developers.kakao.com/docs/en/javascript/download)
