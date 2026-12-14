# Consumer 실시간 위치 업데이트 배포

이 패키지는 Consumer 정적 웹만 갱신합니다. 소비자 앱이 이미 위치 권한을 허용받은 경우에만 현재 위치를 자동 감지하고, 동네 코드가 바뀌면 쿠폰·커뮤니티 피드와 상단 동네 표시를 갱신합니다. 좌표는 브라우저 안의 행정동 경계 데이터로 변환하며 원시 위도·경도를 서버로 전송하거나 저장하지 않습니다.

권한이 허용되지 않았거나 차단된 방문자는 산본1동 기본 피드를 계속 이용할 수 있고, 자동 진입만으로 위치 권한 팝업을 띄우지 않습니다. 사용자가 화면의 현재 위치 동작을 직접 선택한 경우에만 브라우저가 권한을 요청할 수 있습니다. 브라우저에서는 페이지가 닫혔거나 숨겨진 상태의 백그라운드 GPS 추적을 보장하지 않으므로 감지 watcher는 페이지가 보일 때만 동작합니다. 새 위치 확인 후 동네 안내 토스트는 약 1.5초간 표시됩니다.

## 업로드 및 설치

1. `sobija_live_location.zip`과 `sobija_live_location.zip.sha256`을 WinSCP로 서버의 `/home/ubuntu/tinkerbell/`에 업로드합니다.
2. PuTTY에서 다음을 복사해 실행합니다.

```bash
cd "$HOME/tinkerbell" && \
sha256sum -c sobija_live_location.zip.sha256 && \
unzip -p sobija_live_location.zip install-sobija-live-location.sh | \
sudo bash -s -- "$HOME/tinkerbell/sobija_live_location.zip"
```

설치 스크립트는 ZIP 내부 체크섬·PWA 파일·Consumer UI·정적 자산·중앙 API health·Nginx 설정을 사전 확인한 뒤, 기존 Consumer 정적 웹의 타임스탬프 백업을 만들고 새 파일을 반영합니다. 배포 파일 해시 확인이나 health 확인이 실패하면 이전 웹으로 롤백합니다. Consumer API, MariaDB 스키마/데이터, Nginx 설정 파일은 변경하지 않습니다.
