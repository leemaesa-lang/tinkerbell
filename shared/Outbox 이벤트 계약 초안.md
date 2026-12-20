# Outbox 이벤트 계약 초안

## 1. 현재 상태

현재 프로젝트에는 공통 도메인 이벤트 타입과 개발용 인메모리 이벤트 버스가 있습니다. Outbox 이벤트를 PostgreSQL에 저장하는 테이블, Drizzle 스키마, migration, worker, broker 어댑터는 아직 구현되지 않았습니다.

현재 구현 파일은 다음과 같습니다.

- `shared/commerce-events.ts`: 공통 이벤트 타입과 이벤트 본문 타입
- `server/commerce-hardening.ts`: 개발용 인메모리 `CommerceEventBus`
- `server/production-boundaries.md`: 운영 전환 시 DB Outbox와 broker로 교체해야 한다는 경계 문서

이 문서는 위 구현을 운영용 Outbox 구조로 확장할 때 사용할 기준 계약입니다. 문서 작성만 수행했으며 코드, DB, 운영 API, staging, 배포는 변경하지 않았습니다.

## 2. Outbox를 사용하는 목적

업무 데이터 변경과 이벤트 기록을 같은 데이터베이스 트랜잭션에서 처리합니다. 업무 데이터는 저장됐지만 이벤트가 사라지는 문제를 막기 위한 구조입니다.

```text
트랜잭션 시작
  ├─ 업무 데이터 변경
  └─ outbox_events 이벤트 기록
트랜잭션 커밋
  └─ Outbox worker가 이벤트 발행
      ├─ 성공: 발행 완료 기록
      └─ 실패: 재시도 예약
```

이벤트 발행 실패가 업무 트랜잭션을 되돌리는 구조는 사용하지 않습니다. 업무 데이터와 Outbox 레코드가 모두 커밋된 뒤 worker가 비동기로 전달합니다.

## 3. 현재 공통 이벤트 계약

현재 이벤트 타입은 다음과 같습니다.

```ts
export type CommerceEventType =
  | "coupon.created"
  | "coupon.updated"
  | "coupon.published"
  | "coupon.paused"
  | "coupon.ended"
  | "coupon.quantity_changed"
  | "coupon.claimed"
  | "coupon.redeemed"
  | "reservation.created"
  | "reservation.updated"
  | "reservation.cancelled"
  | "chat.message_created"
  | "media.uploaded";
```

현재 공통 이벤트 본문은 다음 필드를 가집니다.

```ts
export type CommerceDomainEvent<TPayload = Record<string, unknown>> = {
  eventId: string;
  eventType: CommerceEventType;
  aggregateId: string;
  aggregateVersion: number;
  occurredAt: string;
  correlationId?: string;
  idempotencyKey?: string;
  payload: TPayload;
};
```

`eventId`는 이벤트의 전역 식별자입니다. `aggregateId`와 `aggregateVersion`은 같은 쿠폰, 예약, 채팅방 등 aggregate의 순서를 확인하는 데 사용합니다.

`correlationId`는 하나의 사용자 요청에서 이어진 작업을 추적하는 값입니다. `idempotencyKey`는 동일한 명령의 재전송을 중복 처리하지 않기 위한 값입니다.

## 4. Outbox 레코드 계약

Outbox 레코드는 업무 트랜잭션 안에서 생성됩니다. 이벤트 본문은 JSONB로 저장하고, 검색과 재처리에 필요한 식별자는 별도 컬럼으로 저장합니다.

| 필드 | 타입 | 필수 | 설명 |
|---|---|---:|---|
| `id` | UUID | 예 | Outbox 레코드의 내부 식별자 |
| `event_id` | UUID | 예 | 외부 발행 시에도 유지하는 이벤트 식별자 |
| `event_type` | TEXT 또는 enum | 예 | `coupon.claimed`와 같은 이벤트 종류 |
| `aggregate_type` | TEXT | 예 | `coupon`, `reservation`, `chat_room` 등 |
| `aggregate_id` | TEXT 또는 UUID | 예 | 이벤트가 변경한 aggregate 식별자 |
| `aggregate_version` | INTEGER 또는 BIGINT | 예 | aggregate 변경 순번 |
| `payload` | JSONB | 예 | 이벤트의 업무 데이터 |
| `occurred_at` | TIMESTAMPTZ | 예 | 업무 이벤트가 발생한 시각 |
| `status` | enum | 예 | 처리 상태 |
| `attempt_count` | INTEGER | 예 | 발행 시도 횟수 |
| `available_at` | TIMESTAMPTZ | 예 | 다음 발행 시도 가능 시각 |
| `locked_at` | TIMESTAMPTZ | 아니오 | worker가 처리 중으로 잠근 시각 |
| `locked_by` | TEXT | 아니오 | 처리 worker 식별자 |
| `published_at` | TIMESTAMPTZ | 아니오 | broker 발행 성공 시각 |
| `last_error` | TEXT | 아니오 | 마지막 실패 원인 |
| `correlation_id` | TEXT | 아니오 | 요청 추적 식별자 |
| `idempotency_key` | TEXT | 아니오 | 원 요청의 중복 방지 키 |
| `created_at` | TIMESTAMPTZ | 예 | 레코드 생성 시각 |
| `updated_at` | TIMESTAMPTZ | 예 | 레코드 수정 시각 |

`event_id`에는 유니크 제약을 둡니다. 같은 이벤트가 worker 재시작이나 네트워크 재시도로 여러 번 전송되더라도 소비자가 중복을 제거할 수 있어야 합니다.

## 5. 처리 상태

Outbox 상태는 다음 값을 사용합니다.

| 상태 | 의미 | 다음 상태 |
|---|---|---|
| `PENDING` | 발행 대기 중 | `PROCESSING`, `FAILED` |
| `PROCESSING` | worker가 처리 중 | `PUBLISHED`, `FAILED`, `PENDING` |
| `PUBLISHED` | broker 발행 성공 | 없음 |
| `FAILED` | 현재 시도 실패 | 재시도 시 `PENDING`, 한도 초과 시 유지 |
| `DEAD_LETTER` | 자동 재시도 한도 초과 | 운영자 재처리 시 `PENDING` |

`PROCESSING` 상태에서 worker가 중단될 수 있으므로 오래된 잠금은 회수할 수 있어야 합니다. 예를 들어 `locked_at`이 일정 시간보다 오래된 레코드는 다른 worker가 다시 `PENDING`으로 전환한 뒤 처리합니다.

## 6. 데이터베이스 트랜잭션 계약

업무 상태 변경과 Outbox 기록은 같은 트랜잭션에서 수행합니다.

```ts
await db.transaction(async (tx) => {
  const updated = await updateBusinessRow(tx, command);

  await tx.insert(outboxEvents).values({
    eventId: randomUUID(),
    eventType: "coupon.claimed",
    aggregateType: "coupon",
    aggregateId: updated.couponId,
    aggregateVersion: updated.version,
    payload: buildCouponClaimedPayload(updated),
    occurredAt: new Date(),
    status: "PENDING",
    attemptCount: 0,
    availableAt: new Date(),
    correlationId: command.correlationId,
    idempotencyKey: command.idempotencyKey,
  });
});
```

업무 데이터 저장이 실패하면 Outbox 레코드도 저장하지 않습니다. Outbox 레코드 저장이 실패하면 업무 데이터도 커밋하지 않습니다.

외부 HTTP 호출, Redis publish, Kafka publish는 이 DB 트랜잭션 안에서 직접 실행하지 않습니다. 외부 전송은 커밋 이후 Outbox worker가 실행합니다.

## 7. Worker 조회와 잠금

worker는 처리 가능한 레코드를 작은 batch로 조회합니다. 여러 worker가 같은 이벤트를 동시에 처리하지 않도록 PostgreSQL 행 잠금을 사용합니다.

개념적인 조회 조건은 다음과 같습니다.

```sql
SELECT id
FROM outbox_events
WHERE status IN ('PENDING', 'FAILED')
  AND available_at <= now()
ORDER BY created_at, id
FOR UPDATE SKIP LOCKED
LIMIT 100;
```

조회한 레코드는 같은 트랜잭션에서 `PROCESSING`으로 변경하고 `locked_at`, `locked_by`를 기록합니다. 트랜잭션이 커밋된 뒤 broker 발행을 수행합니다.

broker 발행이 성공하면 다음 값을 기록합니다.

- `status = 'PUBLISHED'`
- `published_at = 현재 시각`
- `updated_at = 현재 시각`
- `locked_at = NULL`
- `locked_by = NULL`

broker 발행이 실패하면 다음 값을 갱신합니다.

- `status = 'FAILED'` 또는 재시도 가능한 경우 `PENDING`
- `attempt_count = attempt_count + 1`
- `available_at = backoff 계산 결과`
- `last_error = 제한된 오류 메시지`
- `locked_at = NULL`
- `locked_by = NULL`

## 8. 재시도 정책

재시도는 지수 백오프를 사용합니다. 기본 예시는 다음과 같습니다.

```text
1회: 5초
2회: 30초
3회: 2분
4회: 10분
5회: 1시간
```

최대 시도 횟수는 환경 설정으로 둡니다. 기본 한도를 초과하면 `DEAD_LETTER`로 전환합니다.

다음 오류는 재시도 대상이 될 수 있습니다.

- broker 연결 실패
- 일시적인 네트워크 오류
- broker의 5xx 응답
- 소비자 endpoint의 일시적인 unavailable 응답

다음 오류는 자동 재시도 전에 원인을 확인해야 합니다.

- payload schema validation 실패
- 지원하지 않는 `event_type`
- aggregate version 충돌
- 인증·권한 오류
- 잘못된 대상 tenant 또는 매장 식별자

`last_error`에는 카드번호, 인증 토큰, PIN, 주민번호, 계좌번호와 같은 민감정보를 저장하지 않습니다.

## 9. 중복 발행과 소비자 멱등성

Outbox worker는 발행 성공 직후 상태를 저장하기 전에 중단될 수 있습니다. 따라서 같은 이벤트가 broker에 두 번 발행될 수 있습니다. 이 구조는 at-least-once 전달을 기본값으로 합니다.

소비자는 반드시 `event_id`를 기준으로 멱등 처리해야 합니다.

```text
이미 처리한 event_id인가?
  ├─ 예: 처리 결과를 재사용하고 업무 변경을 반복하지 않음
  └─ 아니오: 업무 처리 후 consumer_inbox 또는 처리 기록에 event_id 저장
```

동일 aggregate에서 순서가 필요한 소비자는 `aggregate_id`와 `aggregate_version`을 함께 확인합니다. 더 낮은 버전의 이벤트가 늦게 도착하면 무조건 최신 상태를 덮어쓰지 않습니다.

## 10. 이벤트 payload 규칙

이벤트 payload는 화면용 응답 전체를 복사하지 않습니다. 소비자가 업무를 처리하는 데 필요한 최소 데이터만 포함합니다.

payload에는 다음 값을 포함할 수 있습니다.

- aggregate 식별자
- 변경된 상태
- 변경 전후를 구분하는 업무 값
- 발생한 사용자 또는 시스템 주체의 식별자
- tenant 또는 매장 식별자
- 이벤트에 필요한 시간 값
- schema version

payload에는 다음 값을 포함하지 않습니다.

- 원시 카드번호와 CVC
- 계좌번호와 주민번호 또는 사업자번호 원문
- 인증 토큰과 세션 쿠키
- PIN 평문
- 불필요한 개인정보
- 대용량 이미지 원본

이미지는 object key 또는 안전한 참조 식별자만 전달합니다.

## 11. 이벤트 envelope 예시

```json
{
  "eventId": "6d6c9a8d-0d2d-4b1b-89d9-1e1a33db8c3e",
  "eventType": "coupon.claimed",
  "aggregateType": "coupon",
  "aggregateId": "coupon-123",
  "aggregateVersion": 8,
  "occurredAt": "2026-12-20T10:00:00.000Z",
  "correlationId": "request-456",
  "idempotencyKey": "claim-user-1-coupon-123-20261220",
  "schemaVersion": 1,
  "payload": {
    "couponId": "coupon-123",
    "userCouponId": "user-coupon-789",
    "userId": "user-1",
    "storeId": "store-12",
    "status": "ACTIVE",
    "expiresAt": "2026-12-30T23:59:59.000Z"
  }
}
```

## 12. 이벤트 종류별 aggregate 기준

| 이벤트 | aggregate type | aggregate ID 기준 |
|---|---|---|
| `coupon.created` | `coupon` | 쿠폰 ID |
| `coupon.updated` | `coupon` | 쿠폰 ID |
| `coupon.published` | `coupon` | 쿠폰 ID |
| `coupon.paused` | `coupon` | 쿠폰 ID |
| `coupon.ended` | `coupon` | 쿠폰 ID |
| `coupon.quantity_changed` | `coupon` | 쿠폰 ID |
| `coupon.claimed` | `coupon` | 쿠폰 ID 또는 발급 쿠폰 ID를 payload에 포함 |
| `coupon.redeemed` | `coupon` | 쿠폰 ID 또는 발급 쿠폰 ID를 payload에 포함 |
| `reservation.created` | `reservation` | 예약 ID |
| `reservation.updated` | `reservation` | 예약 ID |
| `reservation.cancelled` | `reservation` | 예약 ID |
| `chat.message_created` | `chat_room` | 채팅방 ID |
| `media.uploaded` | `media` | 미디어 ID |

실제 기준 ID는 해당 업무 aggregate의 소유권과 버전 관리 방식에 맞춰 확정해야 합니다. 쿠폰 발급과 사용처럼 쿠폰 원본과 사용자 쿠폰의 상태가 동시에 바뀌는 경우에는 두 식별자의 관계를 payload에 명시합니다.

## 13. SSE와 Outbox의 관계

현재 `/api/events` SSE는 쿠폰 변경을 전달하는 화면 알림 계층입니다.

```http
GET /api/events
Accept: text/event-stream
Authorization: Bearer <short-lived-access-token>
```

SSE 연결 자체가 영속 이벤트 저장소가 되어서는 안 됩니다. SSE 연결이 끊긴 동안 발생한 이벤트는 REST canonical API를 다시 조회해 보정합니다.

운영 구조에서는 다음처럼 분리합니다.

```text
업무 트랜잭션
  → PostgreSQL outbox_events
  → Outbox worker
  → broker 또는 내부 이벤트 전달 계층
  → SSE gateway / WebSocket gateway / 다른 서비스
```

SSE로 전달하는 payload는 원본 Outbox payload의 축약본일 수 있습니다. 화면은 SSE payload를 최종 데이터로 사용하지 않고 canonical REST API를 다시 조회합니다.

## 14. 보관과 삭제

`PUBLISHED` 이벤트는 감사와 장애 분석에 필요한 기간 동안 보관합니다. 보관 기간은 운영 정책으로 결정하며, 삭제 작업은 미처리 이벤트를 제외해야 합니다.

삭제 조건의 기본 원칙은 다음과 같습니다.

- `PENDING`, `PROCESSING`, `FAILED`, `DEAD_LETTER`는 자동 삭제하지 않음
- `PUBLISHED`이고 보관 기간이 지난 레코드만 아카이브 또는 삭제
- 삭제 전 event count와 oldest event age를 모니터링
- 삭제 작업도 batch 단위로 실행
- 필요하면 cold storage에 envelope를 보관

## 15. 모니터링 기준

다음 지표를 기록합니다.

- 대기 중인 Outbox 레코드 수
- 가장 오래된 미처리 이벤트의 나이
- 분당 발행 성공 수
- 분당 발행 실패 수
- 이벤트 종류별 실패 수
- 재시도 횟수 분포
- Dead-letter 수
- broker 발행 지연 시간
- 처리 중 잠금이 오래 유지된 레코드 수

다음 조건에서는 운영 알림을 발생시킵니다.

- oldest pending age가 허용 한도를 초과한 경우
- Dead-letter가 새로 생성된 경우
- 동일 event type의 실패가 급증한 경우
- worker heartbeat가 끊긴 경우
- broker 연결이 끊긴 경우

## 16. 보안과 권한

Outbox worker는 필요한 테이블과 broker topic에만 접근하도록 별도 권한을 사용합니다. 웹 요청 처리 계정이 임의로 Outbox 레코드를 수정하거나 재발행하지 못하도록 권한을 분리합니다.

관리자 재처리는 별도 감사 로그를 남깁니다. 재처리 시 원래 `event_id`를 변경하지 않고 재처리 작업 ID를 별도로 기록합니다.

tenant 또는 매장 식별자가 포함된 이벤트는 소비자 서비스가 해당 tenant 경계를 다시 검증해야 합니다. 이벤트를 받았다는 사실만으로 권한이 부여되지는 않습니다.

## 17. 구현 전 확정해야 할 항목

운영 구현 전에 다음 항목을 확정합니다.

1. PostgreSQL `outbox_events`의 실제 컬럼 타입과 enum 이름
2. `aggregate_id`를 UUID로 통일할지 문자열로 허용할지
3. aggregate version을 어느 트랜잭션에서 증가시킬지
4. 이벤트 payload schema version 규칙
5. worker batch 크기와 polling 주기
6. 잠금 회수 시간
7. 최대 재시도 횟수와 backoff 값
8. Dead-letter 재처리 승인 절차
9. Redis Streams, Kafka 또는 다른 broker 선택
10. 소비자별 inbox 또는 event 처리 기록 테이블
11. 이벤트 보관 기간과 아카이브 방식
12. tenant 권한과 감사 로그 연결 방식
13. 이벤트 payload에서 제외할 개인정보 목록
14. 개발 Preview와 운영 환경의 이벤트 경로 분리

## 18. 완료 기준

Outbox 구현은 다음 조건을 모두 충족한 뒤 완료로 판단합니다.

- 업무 변경과 Outbox insert가 같은 DB 트랜잭션으로 처리됨
- `event_id` 유니크 제약이 적용됨
- worker가 `SKIP LOCKED` 방식으로 안전하게 batch를 확보함
- worker 재시작 후 처리 중 이벤트를 회수할 수 있음
- broker 발행 실패가 재시도됨
- 재시도 한도 초과 이벤트가 Dead-letter로 분류됨
- 소비자가 `event_id` 기준으로 멱등 처리함
- aggregate version 순서가 필요한 이벤트에서 검증됨
- 민감정보가 payload와 오류 로그에 저장되지 않음
- 이벤트 발행 지연과 실패 지표가 운영 모니터링에 연결됨
- SSE와 REST canonical API의 역할이 분리됨
- 관련 통합 테스트와 migration 검증이 통과함

## 19. 현재 결론

현재 프로젝트에는 Outbox로 확장할 수 있는 공통 이벤트 envelope가 있습니다. 그러나 영속 Outbox 테이블과 처리 worker는 아직 없습니다.

따라서 현재 상태는 **“공통 이벤트 타입 구현됨, Outbox 저장·발행 계약 미구현”**입니다. 이 문서는 향후 DB migration, worker, broker, consumer 멱등성 구현을 시작할 때 사용할 기준 초안입니다.
