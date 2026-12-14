# Consumer 쿠폰 총 발행 매수 API 패키지

이 ZIP은 `ConsumerCouponDto.totalQuantity` 및 `total_quantity`를 반환하는 API 실행 번들만 교체합니다. 쿠폰 테이블에 이미 저장된 `quantity`, `distributionMultiplier`, `freeDistributionMode`를 읽어 기존 `couponDistributionCapacity` 규칙으로 총량을 계산하고, 현재 잔여량과 별도로 직렬화합니다.

## 포함 범위와 금지 작업

- 포함: `/srv/tinkerbell/dist/index.js`용 단일 API 번들, 설치 스크립트, 내부 체크섬.
- 제외: Consumer/Business/Admin 정적 파일, Nginx, systemd 설정 변경, `/etc/tinkerbell/api.env`, 데이터베이스 migration/schema 변경, seed 또는 fixture, DB insert/update/delete.
- 설치 전에는 기존 API 번들의 타임스탬프 백업을 만들고, API 파일만 원자적으로 교체합니다. 재시작 후 `/api/health`가 성공하지 않으면 자동으로 기존 번들을 복구하고 API를 재시작합니다.
- 이 패키지만 설치해도 브라우저에 새 문구가 보이는 것은 아닙니다. Consumer 정적 ZIP도 별도로 배포해야 카드가 새 API 필드를 표시합니다.

## WinSCP/PuTTY 적용

1. `sobija-api.zip`과 `sobija-api.zip.sha256`를 서버의 `$HOME/tinkerbell/`에 업로드합니다. `api.env` 또는 다른 설치 파일은 덮어쓰지 않습니다.
2. 체크섬이 정확히 일치하는지 확인합니다.

   ```bash
   cd "$HOME/tinkerbell"
   sha256sum -c sobija-api.zip.sha256
   ```

3. `sobija-api.zip: OK`인 경우에만 API 전용 설치기를 실행합니다.

   ```bash
   unzip -p "$HOME/tinkerbell/sobija-api.zip" sobija-api/install-sobija-api.sh |
     bash -s -- "$HOME/tinkerbell/sobija-api.zip"
   ```

4. 성공 출력에서 `API_UPDATE=OK`, `API_HEALTH={"status":"ok"}`, `STATIC_SITES=UNCHANGED`, `NGINX_ENV_DATABASE=UNCHANGED`를 확인합니다. 실패 시 installer가 `API_ROLLBACK_BACKUP`을 출력합니다. 기존 API 백업은 새 버전이 정상 동작하는지 확인할 때까지 보관합니다.

5. 읽기 전용 API 응답 확인이 필요하면 기존 Consumer 테스트 host/세션에서 쿠폰 GET 응답의 `totalQuantity`(또는 `total_quantity`)와 `remainingQuantity`/`remaining_quantity`가 구분되어 있는지 확인합니다. `issued_count`·`download_count`는 현재까지의 다운로드 수이지 총 발행 한도가 아닙니다. 테스트를 위해 새 쿠폰을 발급하거나 DB를 수정하지 않습니다.
