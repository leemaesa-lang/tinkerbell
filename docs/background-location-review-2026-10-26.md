# 백그라운드 위치 수집·지오펜싱 검토 — 2026-10-26

> **역사 자료 — 현행 구현 지침이 아닙니다.** 이 문서의 합성 2km 지오펜스·서버 측 합성 좌표 제안은 이후 폐기되었습니다. 현재 동작과 제한은 [소비자 위치 필수 지침](CONSUMER-LOCATION-MANDATORY-DIRECTIVE.md)을 따릅니다. Consumer 좌표는 기기 안에서만 행정동 코드 판정에 사용하며 서버 전송·저장 또는 근접 거리 노출을 허용하지 않습니다. 아래 법률·플랫폼 조사 내용은 당시 검토 기록으로만 보존합니다.

## 현재 승인 범위

사용자는 기존 검색 전용 정책을 백그라운드 위치 수집·저장 정책으로 변경하는 데 동의했다. 다만 현재 스테이징 격리 증빙은 미확인 상태이며, 이번 단계는 동의·권한·철회·보존·삭제 설계와 격리된 Central Mock 검토까지만 허용한다. 새 백그라운드 기능은 합성 좌표만 사용하며 실제 위치를 수집·전송하지 않는다. 기존 Home/Community의 사용자가 직접 시작하는 일회성 현 위치 검색은 유지한다. Root managed DB의 스키마·마이그레이션·쓰기, 실사용자 대상 푸시, FCM/APNs/Web Push 발송은 허용 범위가 아니다.

## 법률·플랫폼 확인 사항

현행 위치정보법 제9조는 개인위치정보를 대상으로 하는 위치기반서비스사업을 하려는 자에게 신고를 요구한다. 이 내용은 법률 조문에서 확인했지만, 팅커벨 법인의 실제 신고 상태나 이 서비스가 해당하는 구체적 사업자 유형은 제출된 증빙이나 법률 검토 없이 확인할 수 없다.[1]

위치정보법 제18조 관련 공식 생활법령 안내에 따르면 개인위치정보 수집 전에 이용약관에 사업자 연락처, 이용자 권리와 행사방법, 서비스 내용, 확인자료의 보유 근거·기간, 위치정보의 목적·보유기간, 수집방법 등을 명시하고 동의를 받아야 한다. 동의를 받지 않거나 범위를 넘는 수집은 허용되지 않는다고 안내한다.[2]

같은 법 제16조 관련 안내는 위치정보 수집·이용·제공 사실 확인자료를 자동으로 기록·보존하도록 설명한다. 제23조 관련 안내는 목적을 달성한 개인위치정보를 확인자료 등 법정 보존 대상과 구분해 즉시 파기하도록 하며, 별도 보유 동의 등 법정 예외를 설명한다. 확인한 안내문만으로 숫자로 된 보유기간을 확정하지 않는다. 따라서 실제 운영 전에 원시 좌표와 법정 확인자료를 분리해 각각의 보유 근거·기간을 법률 검토로 확정해야 한다.[3]

현재 Consumer와 Merchant는 React/Vite 웹 앱이다. 웹 Geolocation API는 HTTPS와 이용자 권한이 필요하다. 웹/PWA만으로 앱 종료 상태에서 주기적으로 GPS를 얻고 서버에 전송하는 동작을 보장할 수 없다.[4]

종료·백그라운드 상태의 위치 이벤트는 패키징된 네이티브 앱에서 OS 위치 API로 설계해야 한다. Apple은 백그라운드 위치 capability와 적절한 권한, 사용자에게 보이는 설명을 요구하며, OS가 앱을 정지·종료하거나 이벤트를 지연 전달할 수 있다고 설명한다.[5] Android는 핵심 기능에 필요한 경우에만 백그라운드 권한을 요청하고 이용자에게 명확히 고지하도록 권고한다. 백그라운드 위치 업데이트는 기기 절전 제한으로 몇 차례/시간 수준까지 제한될 수 있고, geofence 알림도 수 분 지연될 수 있다. 따라서 ‘실시간 즉시’는 보장 가능한 SLA로 약속하면 안 된다.[6][7]

## 구현 권고안 — 설계·Mock 한정

가입과 프로필 저장은 계속 닉네임만으로 끝나며 위치 권한을 요구하거나 거부를 이유로 사용을 막지 않는다. 위치 추적은 가입 동선과 분리해 앱 진입 후 별도 설명과 명시적 동의를 거쳐 시작한다. 위치 수집 동의, 마케팅 알림 수신 동의, OS 알림 권한을 각각 구분하고, 설정에서 추적 중단·동의 철회가 가능해야 한다. 철회 시 네이티브 geofence를 해제하고 Mock/후속 서버의 최신 위치 상태를 삭제하는 경로를 둔다.

현재 저장소에는 네이티브 iOS/Android 패키지가 확인되지 않았다. 우선 TypeScript `LocationTrackingAdapter` 인터페이스와 synthetic-only Mock adapter를 둘 수 있다. 실제 앱 종료 상태 위치 모듈은 후속 네이티브 패키징 승인과 iOS·Android 권한/스토어 심사 전까지 구현 완료로 간주하지 않는다.

Central Mock(3104) 테스트 경로는 `outside`/`inside` 같은 합성 시나리오 이름만 받으며 위·경도 입력을 받지 않는다. 서버 내부에서만 고정 합성 좌표를 만들어 매장 중심으로 2km Haversine 판정을 수행하고, `FakeLocationPushSink`에 가짜 이벤트를 기록한다. Fake Sink payload에는 위치 좌표를 넣지 않고 합성 사용자·매장·쿠폰 식별자, 이벤트 시각, 멱등 키만 포함한다. 각 검증된 Preview session token의 SHA-256 scope로 위치·동의·Fake Sink 상태를 분리해 같은 demo actor를 쓰는 세션끼리 상태를 공유하지 않으며, 원문 token은 저장하지 않는다. 중복 방지는 global capped FIFO가 아니라 각 세션의 현재 위치 generation에 종속되므로 서로 다른 세션의 높은 이벤트량으로 활성 15분 키가 밀려나지 않는다. Root MySQL의 `users.last_lat`, `users.last_lng`, `users.last_located_at` 추가는 격리 Go 증빙 전까지 코드/DDL에 반영하지 않는다.

데이터 모델은 마지막 좌표 한 건만 유지하고 이동 이력은 만들지 않는 방향을 권고한다. Mock에서는 합성 위치의 TTL을 15분으로 고정하고 철회 시 합성 좌표/geofence/Fake Sink 상태를 삭제한다. 실제 위치 수집·이용 사실 확인자료의 자동 기록과 법정 보존기간은 별도 법률 검토 게이트다. 사용자의 요청에 있는 향후 ‘주기적 서버 업로드’ 주기와 네이티브 geofence 이벤트 업로드 방식은 이번 Mock에서 구현하거나 확정하지 않았으며, 실제 위치 전송 전에 별도 설계 승인해야 한다.

## Mock 실행 환경 확인

최초 로컬 port-3104 프로세스에서 PortOne 환경변수 이름이 비어 있지 않은 것을 발견해 해당 개발 프로세스를 중지했다. 이 과정에서 결제·본인확인·푸시 제공자 endpoint는 호출하지 않았다. 최종 Mock 서버는 DB/결제/신원확인/푸시 환경변수를 비운 프로세스로 재기동했고, 값은 출력하지 않은 채 모두 비어 있음을 확인했다. 최종 smoke는 합성 시나리오만 사용했다. 이는 local in-memory 경로 검증일 뿐, 운영망 egress 차단 증빙이나 5대 인프라 격리 Go 증거가 아니다.

## References

[1]: https://law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1015334419 "위치정보의 보호 및 이용 등에 관한 법률 제9조 위치기반서비스사업의 신고"
[2]: https://easylaw.go.kr/CSP/CnpClsMainBtr.laf?popMenu=ov&csmSeq=1702&ccfNo=2&cciNo=1&cnpClsNo=2 "개인위치정보 수집·이용 시 동의 획득"
[3]: https://www.easylaw.go.kr/CSP/CnpClsMainBtr.laf?popMenu=ov&csmSeq=1702&ccfNo=2&cciNo=1&cnpClsNo=3 "기록·보존, 누설금지, 파기의무 등"
[4]: https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API "Geolocation API"
[5]: https://developer.apple.com/documentation/corelocation/handling-location-updates-in-the-background "Handling location updates in the background"
[6]: https://developer.android.com/develop/sensors-and-location/location/background "Access location in the background"
[7]: https://developer.android.com/develop/sensors-and-location/location/geofencing "Create and monitor geofences"
