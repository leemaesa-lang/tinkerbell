# 상용화 연동 경계

현재 실행 가능한 개발 환경에서는 `consumer-repository`와 `shared-coupons`가 개발용 저장소로 동작합니다.

## 운영 전 필수 어댑터 교체

1. `x-user-id` 헤더를 신뢰하지 말고 OAuth/session의 서버 측 subject로 대체합니다.
2. `server/commerce-hardening.ts`의 인메모리 이벤트 버스를 DB Outbox + Redis/Kafka 어댑터로 교체합니다.
3. 쿠폰 발급·수량 차감·월별 제한은 운영 DB 트랜잭션과 유니크 제약으로 처리합니다.
4. 이미지 원본은 S3 호환 저장소에 업로드하고, DB에는 object key와 검사 상태만 저장합니다.
5. 채팅 메시지는 영구 DB에 저장하고 WebSocket/SSE는 전달 계층으로만 사용합니다.
6. 사업자·관리자 API는 매장/사업자 tenant 권한과 감사 로그를 서버에서 검증합니다.

이 파일은 기능 완료를 가장하지 않기 위한 배포 전 체크리스트입니다. 개발용 메모리 저장소를 운영 데이터베이스로 사용하지 않습니다.
