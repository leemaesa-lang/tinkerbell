# Consumer GPS → 행정동 경계 데이터 출처 및 이용 조건

> **역사 자료 (ARCHIVED / SUPERSEDED, 2026-10-26):** 아래 내용은 GPS 기반 실시간 행정동 타깃 설계 당시의 데이터 출처 검토 기록이다. 현재 승인 정책은 GPS 좌표의 계정 저장 및 GPS 기반 광고 타깃을 금지하고, GPS→행정동 경계 변환 데이터·코드·빌더는 앱에서 제거했다. 이 문서는 감사 추적을 위해 보존되며 현행 기능, 데이터 취득 또는 배포 승인이 아니다.

**검토일:** 2026-10-26

**당시 판단:** 상업 서비스에 사용할 수 있고 수정·재배포 조건을 충족하는 SGIS 파생 경계 데이터를 후보로 검토했다. VWorld의 비상업·변경금지 파일은 사용하지 않는 것으로 판단했다. *(역사 기록이며 현재 구현에는 적용하지 않음)*

## 당시 검토한 데이터

`vuski/admdongkor` 저장소의 `ver20261001/HangJeongDong_ver20261001.geojson`을 후보 데이터로 검토했다. 저장소의 데이터 라이선스는 가공·추가한 데이터에 Creative Commons Attribution 4.0 International(CC BY 4.0)을 적용한다고 명시한다. 같은 고지는 원자료가 통계청 SGIS의 공공누리 제1유형으로 개방된 행정동 경계이며 출처표시 의무를 유지한다고 밝힌다. 저장소는 행정기관코드 10자리 필드 `adm_cd2`와 WGS84(EPSG:4326) GeoJSON 형식을 설명한다. 버전 파일의 확인된 원본 크기는 34,652,038 bytes이다. 당시에도 코드 체계와 저장소의 정합성 및 앱 번들용 가공 결과는 별도 검증이 필요하다고 기록했다.

CC BY 4.0은 저작물의 복제·공유와 수정본 제작·공유를 허용하며, 저작자 표시와 변경 사실을 포함한 출처표시가 필요하다. 공공누리 제1유형도 영리 목적 이용과 2차적 저작물 작성을 허용하되 출처표시를 요구한다. 이는 당시 후보 자료 검토 기록이며 현행 앱에서 해당 데이터를 사용하거나 재배포할 권한을 부여하지 않는다.

당시 검토했던 표시 문구:

> 본 데이터는 통계청 통계지리정보서비스(SGIS)에서 공공누리 제1유형으로 개방한 행정동 경계를 가공한 것이며(가공: vuski/admdongkor, ver20261001), CC BY 4.0으로 배포됩니다. 경계 파일은 앱의 GPS 행정동 판정용으로 단순화·패킹되어 원본과 다를 수 있습니다.

저장소는 자료를 있는 그대로 제공하고 일부 지역의 경계가 실제와 다를 수 있다고 면책한다. 당시 문서는 데이터 코드의 앱 행정동 목록 대조, 폴리곤 중첩·누락 점검 및 알려진 테스트 위치의 결과 검증을 배포 전 조건으로 기록했다. 해당 GPS 판정 데이터와 관련 구현은 현재 활성 경로에서 제거되어 있다.

## 제외했던 데이터

VWorld `(센서스경계) 행정동경계`(dataset id `30017`)는 전국 SHP, 96 MB, 2026-04-10 갱신으로 공개되어 있지만 페이지에 CC BY-NC-ND(저작자표시·비영리·변경금지) 조건이 표시되어 있다. 당시 상업 서비스와 행정동 판정용 가공에 부합하지 않는다고 판단해 후보에서 제외했다.

## 당시 확인한 출처 링크

[1]: https://sgis.mods.go.kr/view/pss/openDataIntrcn "국가데이터처 SGIS 통계지역경계 자료제공 목록"
[2]: https://www.kogl.or.kr/info/licenseType1.do "공공누리 제1유형 일반증서"
[3]: https://github.com/vuski/admdongkor/blob/master/LICENSE-DATA "admdongkor boundary data license and required attribution"
[4]: https://github.com/vuski/admdongkor/tree/master/ver20261001 "admdongkor version 20261001 boundary data"
[5]: https://api.github.com/repos/vuski/admdongkor/contents/ver20261001/HangJeongDong_ver20261001.geojson "Versioned GeoJSON file metadata"
[6]: https://creativecommons.org/licenses/by/4.0/ "Creative Commons Attribution 4.0 International"
[7]: https://www.vworld.kr/dtmk/dtmk_ntads_s002.do?dsId=30017 "VWorld census administrative-dong boundary dataset and license"
