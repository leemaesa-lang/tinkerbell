# 소비자 기기 위치 → 행정동 경계 자료 검토 (2026-10-31)

## 적용 범위

소비자 기기 위치는 앱 안에서 행정동을 판정하는 데만 사용한다. 판매글과 서버에는 공식 행정동 코드만 전달하고, 원시 GPS 좌표나 위치 이력은 보내거나 저장하지 않는다. 중고 장터에는 반경 기반 검색, 위치 동의 체크박스, 동네 선행 선택을 요구하지 않는다.

## 출처와 이용 조건

- 국가데이터처 SGIS 자료제공 목록은 센서스용 행정구역 경계(전체/시도/시군구/읍면동)를 전국 SHP로 공개한다고 안내한다. 경계 기준 시점은 매년 6월 30일이며, 기본 좌표계 안내는 UTM-K, EPSG:5179이다. 출처: https://sgis.mods.go.kr/view/pss/openDataIntrcn
- 공공누리 제1유형은 영리 이용과 2차적 저작물 작성을 허용하지만 출처 표시를 요구한다. 출처: https://www.kogl.or.kr/info/licenseType1.do
- `vuski/admdongkor` 데이터는 가공물에 CC BY 4.0을 적용하고, 원자료 SGIS의 공공누리 제1유형 출처 표시를 유지하도록 요구한다. 저장소가 제시한 표기를 배포물에도 유지한다. 출처: https://github.com/vuski/admdongkor/blob/master/LICENSE-DATA
- 사용 자료는 `ver20261001/HangJeongDong_ver20261001.geojson`이다. 출처: https://github.com/vuski/admdongkor/tree/master/ver20261001
- VWorld의 전국 `(센서스경계) 행정동경계`는 CC BY-NC-ND로 표시되어 있어 영리 서비스의 가공·재배포 자료로 채택하지 않는다. 출처: https://www.vworld.kr/dtmk/dtmk_ntads_s002.do?dsId=30017

## 실제 파일 검증 결과

원본 GeoJSON을 다운로드해 형식·코드·좌표를 확인했다. 3,559개의 서로 다른 `adm_cd2` 공식 10자리 코드와 3,559개의 Polygon/MultiPolygon이 있고, 좌표계는 WGS 84 / EPSG:4326이다. 모든 경계 코드는 `packages/region-picker/src/admin-regions.ts`의 정본 코드 목록에 존재했다. 정본의 전체 3,628개 코드 중 69개는 이 자료에 개별 경계 다각형이 없다. 그중 64개는 이름에 `출장소`가 포함된 별도 경계 없는 하위 서비스 코드다. 이 위치가 포함되는 상위 읍·면 폴리곤이 있으면 판정기는 그 상위의 공식 코드만 반환하며 출장소 코드를 임의 생성하지 않는다. 나머지 5개는 `수동면`, `근동면`, `원남면`, `원동면`, `임남면`으로, 경계가 없어 좌표만으로 임의 추정하지 않고 판정 결과를 내지 않는다. 이름이 달라진 지역은 코드로 연결한다.

`consumer/client/public/geo/admin-dong/20261001/`에는 경계 코드·bbox·geometry만 남긴 gzip GeoJSON을 행정구역 단위 16개 파일로 나눠 포함한다. 전체 압축 크기는 약 10 MB이며, 앱은 기기 좌표가 포함되는 권역 파일만 내려받아 사용한다. `scripts/build-admin-dong-boundaries.py`가 파일 형식, 고유 코드, 정본 코드 포함, Polygon geometry, WGS84 범위를 확인하고 이 묶음을 재생성한다. 위치 좌표는 처리 중 브라우저 메모리에만 존재하며, 서버·로그·프로필에 복사하지 않는다.

## 브라우저 위치 권한

`navigator.geolocation.getCurrentPosition()`은 HTTPS 보안 컨텍스트에서만 사용할 수 있으며, 브라우저·운영체제가 허용한 경우에만 현재 기기 위치를 돌려준다. 이미 허용된 권한은 재접속 시 다시 조회할 수 있다. 권한이 거부·차단된 경우 웹사이트가 이를 강제로 켜거나 우회할 수 없다. 위치기반서비스 신고·등록은 브라우저/운영체제의 위치 권한 상태를 대신하지 않는다. 출처: https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/getCurrentPosition

외부 역지오코더에 원좌표를 전송하거나 IP 주소, 임의 좌표, 행정동 사무소까지의 단순 거리로 동네를 추정하지 않는다. 원자료의 경계 정확성·제공 지속성은 보증되지 않으므로 데이터 버전과 출처를 함께 유지한다.
