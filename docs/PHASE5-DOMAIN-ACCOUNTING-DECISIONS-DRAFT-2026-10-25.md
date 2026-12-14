# Root MySQL 도메인·회계 운영 기준 및 잔여 미결사항

- **결정 상태:** 아래 운영 기준 3항목은 사용자가 2026-10-25 승인했다. 구현·DDL·migration은 승인되지 않았다.
- **표시:** `APPROVED POLICY / NOT IMPLEMENTED / DO NOT APPLY`
- **기준일:** 2026-10-25
- **목적:** 할인 비용 부담과 분개, 도메인·사용자 참조, Ledger·이벤트 보존 기준을 공식 기록하고 남은 구현 세부를 구분한다.
- **안전 경계:** Track B의 자동 해제 없는 staging write **NO-GO**는 유지한다. 실제 DB 접속·조회, 코드/DDL/SQL 작성, migration, fixture 쓰기, infrastructure 변경, 외부 호출 및 배포는 하지 않는다.

## 1. 승인된 기준 요약

1. **쿠폰 부담:** 기본 모델은 가맹점 전액 부담이다. 플랫폼 비용 분담은 향후 승인된 플랫폼 프로모션 이벤트의 확장만 허용한다.
2. **사용자 참조:** `users.openId VARCHAR(64)`는 DB 물리 FK 없이 논리 참조한다. 애플리케이션이 Root 경계 안에서 사용자 및 도메인 소속을 검증한다.
3. **거래 경계:** 매장·쿠폰·claim 권위 데이터를 같은 Root MySQL 트랜잭션 경계에서 검증·갱신한다. 확정 redemption 결과, claim 상태, Ledger 및 Outbox 변경은 합의된 잠금 순서로 한 업무 트랜잭션에서 커밋하거나 함께 롤백한다.
4. **보존:** `coupon_ledger_entries`는 최소 5년 이상 영구/준영구 보존한다. `transaction_outbox`, Inbox 및 멱등성 키의 운영 저장 기간은 90일로 하고, 이후 아카이브/정리한다.

Root의 정적 Drizzle schema에서 `users.openId`는 `varchar(64) NOT NULL UNIQUE`로 선언되어 있다. 프로필/identity 관련 참조 컬럼도 정적 정의에 존재하지만, 이번 문서는 DB 메타데이터를 조회하지 않았으며 기존 물리 제약의 실재 여부를 주장하지 않는다. 쿠폰 claim/Ledger 후보 테이블을 구현하거나 저장소를 변경하지 않았다.

## 2. 가맹점 부담 기본 분개와 플랫폼 확장

### 2.1 계산·표시 가정

`G`는 할인 전 승인된 적격 거래 금액, `D`는 승인된 할인액, `N = G − D`는 소비자 부담액이다. 향후 분담형은 `D = Dm + Dp` (`Dm`: 가맹점 부담, `Dp`: 플랫폼 부담)로 표현한다. 예시는 단일 통화와 단순 결제를 가정하며, 세금·PG 수수료·commission·환불·chargeback·포인트·할인 중첩은 포함하지 않는다. 통화별 원장은 정확한 정수 최소 단위로 계산하고, **각 법인·통화 장부별 차변 합계와 대변 합계를 각각 맞춘다.**

Root Ledger는 우선 정산 귀속과 거래 추적을 보장하는 운영 하위원장(subledger)이다. 아래 계정명과 대차 방향은 승인된 운영 모델을 설명하는 기준이며, 실제 법인 계정 코드·세금 표시·총액/순액 회계 처리가 필요한 경우 별도 회계·계약 검토로 매핑한다. 이 문서는 세무·법률 자문이나 법정 총계정원장 적합성 의견이 아니다.

### 2.2 확정 기본: 가맹점 100% 부담

기본 조건은 `Dm = D`, `Dp = 0`이다. 가맹점 장부의 기본 분개는 다음과 같다.

| 장부 | 차변 | 대변 | 균형 |
|---|---|---|---|
| **가맹점 장부** | `정산/PG 미수금` `N`; `가맹점 쿠폰할인(매출차감)` `D` | `적격 매출` `G` | `N + D = G` |
| **플랫폼 정산 장부** *(플랫폼이 소비자 결제를 수납·정산 중계할 때)* | `PG/현금 clearing` `N` | `가맹점 정산 payable` `N` | `N = N` |

따라서 플랫폼은 기본 가맹점 부담 쿠폰에 대해 플랫폼 판촉비/보조금을 인식하지 않는다. 플랫폼이 실제 결제를 수납·정산 중계하지 않는 흐름이라면 플랫폼 clearing/payable 분개는 그대로 적용하지 않고 실제 계약상 채권·채무 흐름에 맞춰 조정한다. 가맹점이 소비자에게 직접 받는 금액은 동일하게 `N`이며, 할인 부담 주체는 가맹점이다.

### 2.3 향후 이벤트 확장: 플랫폼/분담 부담

플랫폼이 부담하는 쿠폰은 기본 동작이 아니다. 개별 프로모션 이벤트에 예산·부담 비율·정산 주체·계정 매핑을 사전 승인한 경우에만 `Dp > 0`을 허용한다. 예시는 다음과 같으며, 플랫폼이 소비자 부담액 `N`을 수납하고 가맹점에 정산하는 단순 가정이다.

| 향후 유형 | 가맹점 장부(예시) | 플랫폼 장부(예시) | 균형 |
|---|---|---|---|
| **플랫폼 100% 부담** (`Dm=0`, `Dp=D`) | 차변 `정산/PG 미수금` `G`; 대변 `적격 매출` `G` | 차변 `PG/현금 clearing` `N`; 차변 `플랫폼 쿠폰 판촉비` `D`; 대변 `가맹점 정산 payable` `G` | 각 장부 모두 차변=대변=`G` |
| **분담** (`D=Dm+Dp`) | 차변 `정산/PG 미수금` `N+Dp`; 차변 `가맹점 쿠폰할인(매출차감)` `Dm`; 대변 `적격 매출` `G` | 차변 `PG/현금 clearing` `N`; 차변 `플랫폼 쿠폰 판촉비` `Dp`; 대변 `가맹점 정산 payable` `N+Dp` | 가맹점 `N+Dp+Dm=G`; 플랫폼 `N+Dp=N+Dp` |

플랫폼이 실제로 돈을 수납하지 않거나 가맹점과 직접 결제되는 경우에는 clearing과 미수/미지급 계정을 계약에 맞게 다시 정한다. 할인 적격액, 세금·수수료, commission, 부분 취소, 환불 및 매출 총액/순액 표시는 별도 적용 세부로 남아 있다. 플랫폼 분담 확장은 기본 가맹점 부담 정책을 자동으로 바꾸지 않는다.

## 3. Root 트랜잭션 소유권과 논리 사용자 참조

### 3.1 도메인별 논리 소유권, 단일 물리 트랜잭션

| 데이터/규칙 | 논리 소유 도메인 | Root 안의 권위·트랜잭션 기준 |
|---|---|---|
| 사업자 계정, 매장, 쿠폰 정의·발행·매장 권한 | Merchant | Merchant 권위 데이터로 관리한다. 기존 Merchant account ID는 유지하며, 물리 테이블이 Root MySQL에 있더라도 Ledger 도메인으로 소유권을 옮기지 않는다. |
| 소비자 coupon claim 및 wallet 상태 | Consumer | `consumer_coupon_claims`를 claim 상태의 권위 기록으로 두고 wallet은 claim 기반 조회 projection으로 구성하는 방안을 유지한다. 중복 잔액 원장을 만들지 않는다. |
| redemption 승인·멱등성·정산 원장·후속 이벤트 | Root Core Ledger | `coupon_redemption_transactions`, append-only `coupon_ledger_entries`, `transaction_outbox`가 해당 책임을 가진다. |

물리적으로 모든 권위 레코드가 Root MySQL에 있어야 단일 트랜잭션, 매장 선잠금, 쿠폰-claim-매장-계정 소속 검증, 상태 변경, Ledger 기록 및 Outbox 생성을 원자적으로 처리할 수 있다. 승인된 고정 잠금 순서는 **인증 계정에 결속된 매장 row 선잠금 → 4중 소속 검증 및 claim 잠금 → redemption/idempotency → Ledger → Outbox**다. 외부 I/O는 업무 트랜잭션 밖에서 Outbox를 통해 처리한다. 멱등 예약 트랜잭션과 최대 5초 업무 트랜잭션 경계는 기존 사양을 유지한다.

### 3.2 `users.openId`: 논리 참조 + 애플리케이션 검증, 물리 FK 미사용

**확정 기준:** `users.openId` (`varchar(64)`)를 사용자 참조의 논리 표준으로 사용하되, 관련 신규 claim/redemption/Ledger 테이블에는 이를 향한 DB 물리 FK를 선언하지 않는다. 관계 무결성은 Root 애플리케이션의 검증과 Root MySQL 트랜잭션으로 보장한다.

- 새 사용자 참조 컬럼은 `userOpenId VARCHAR(64)`로 타입·길이를 표준화하고 `users.openId`와 값이 정확히 일치하는지 사용 시 검증한다. 사용자 식별자는 서버의 인증 컨텍스트에서 얻고, 클라이언트가 보낸 사용자 ID를 권한 근거로 삼지 않는다.
- claim/redemption에서 참조를 생성·변경할 때 동일한 Root DB 트랜잭션 안에서 사용자의 존재와 필요한 계정/claim 소속을 검증한다. 누락·불일치 시 안전하게 거부하고 상태·PIN 실패 횟수·Ledger·Outbox에 부작용을 남기지 않는다.
- `users.openId`와 새 참조 컬럼 사이에 DB `FOREIGN KEY`를 추가하지 않으며, FK cascade로 사용자나 금융 이력을 삭제하지 않는다. 정합성은 앱 검증, 필요한 unique/index 정책, reconciliation으로 점검한다.
- Merchant account ID는 `users.openId`와 별개 식별자다. 기존 Merchant ID를 Consumer 계정으로 자동 변환·병합하지 않는다. 향후 연결이 필요하면 검증 주체·근거·시각·상태를 남기는 명시적 mapping 절차를 승인한다. 전화번호·이메일 일치는 자동 연결이나 사업 권한 상속 근거가 될 수 없다.

Root schema에서 `users.openId`의 정적 선언은 `varchar(64) NOT NULL UNIQUE`다. 이 문서는 현재 DB에 FK가 있는지 조회하거나 기존 constraint를 변경하지 않았으며, no-FK 결정은 앞으로의 도메인 참조 기준이다.

## 4. 확정 보존·아카이브 기준

| 기록 | 승인된 보존 기준 | 상태 기반 안전 규칙 |
|---|---|---|
| **`coupon_ledger_entries` 원장** | 최소 5년 이상, 영구/준영구 보존을 기본으로 한다. | UPDATE/DELETE로 커밋된 항목을 고치지 않는다. 취소·환불은 연결된 역분개를 추가한다. 5년 이후에도 임의 파기하지 않으며 승인된 아카이브·무결성 검증·법적 보존 조건을 적용한다. 더 긴 필수 보존 또는 legal hold가 있으면 더 긴 기간을 따른다. |
| **`transaction_outbox`** | 처리된 이벤트는 90일 운영 보존 후 아카이브/정리한다. | 미전달·재시도·dead-letter·결과 불명 이벤트는 단순히 90일이 지났다고 폐기하지 않는다. 성공 ACK와 대조가 끝난 시점을 보존 기산 기준으로 삼는 것을 구현 해석으로 권고한다. |
| **Consumer/Merchant Inbox 및 `eventId` dedup** | 처리 결과와 dedup 데이터는 90일 운영 보존 후 아카이브/정리한다. | 효과 적용과 dedup 기록은 원자적으로 커밋한다. cleanup 이후 과거 이벤트가 다시 도착해도 중복 효과를 적용하지 않도록 최소 `eventId` 아카이브를 조회하거나 허용된 replay 기간 밖의 이벤트를 거부한다. |
| **멱등성 키·fingerprint·최종 응답** | 예약/최종 결과는 90일 운영 보존 후 아카이브/정리한다. | 동일 키·동일 본문 재시도는 기존 결과를, 다른 본문은 409를 보장한다. `PROCESSING`·`RETRYABLE` 및 결과 불명 건은 terminal 정리 기준이 생기기 전 age-only cleanup하지 않는다. 90일 이후에도 키를 새 redemption으로 조용히 재사용하지 않도록 아카이브/최소 tombstone 또는 만료 replay 거부를 적용한다. 원문 PIN·DI·전화번호·token은 저장하지 않는다. |
| **`coupon_redemption_transactions` 거래 결과** | 이번 승인에서 기간 숫자는 별도로 정하지 않았다. | 감사·원장 참조를 끊지 않도록 관련 Ledger 보존기간과 참조 무결성을 유지할 보존/아카이브 기간을 별도 확정한다. |
| **fingerprint HMAC key version** | 연동된 보존 데이터의 검증 요구기간 동안 유지한다. | 해당 keyVersion의 활성/아카이브 fingerprint가 더 이상 검증되지 않아도 되는 시점을 확인한 뒤 안전하게 폐기한다. 키 원문은 문서나 요청 payload에 포함하지 않는다. |

**90일 기산 해석:** Outbox는 성공적으로 전달·대조된 시점, Inbox는 이벤트 효과가 커밋된 시점, 멱등성 결과는 최종 `SUCCEEDED`/`DECLINED` 결과가 확정된 시점부터 90일을 계산하는 안을 권고한다. 이는 사용자가 승인한 90일 숫자를 유지하면서 pending/불확실 상태를 age-only 삭제하지 않기 위한 운영 해석이다. 실제 archive 필드, 최소 tombstone의 저장 위치와 stale replay 거부 응답은 구현 전에 명시한다.

90일은 업무 테이블의 hot/active 보존 후 아카이브·정리 시점이다. 아카이브는 필요한 감사·dedup 메타데이터까지 모두 즉시 파기한다는 뜻이 아니다. 반대로 아카이브 표식을 유지하는 경우에도 개인정보 최소화·접근통제·감사기록·보존종료 기준을 정한다. 원장 최소 5년 정책은 내부 기준이며 법정 요건 충족을 보증한다고 해석하지 않는다. 관련 법무·회계 책임자가 더 긴 보존 의무를 확인하면 그 기준이 우선한다.

## 5. 승인 상태와 남은 적용 세부

| 항목 | 현재 상태 | 구현 전에 남은 세부 |
|---|---|---|
| 기본 할인 부담·분개 방향 | **승인:** 가맹점 100% 부담; 가맹점 미수금 `N` + 쿠폰할인 `D` / 적격 매출 `G`; 플랫폼 분담은 향후 승인된 프로모션 이벤트만 | 실제 차트 계정코드, 계약상 결제·정산 흐름, 세금/수수료/commission/부분취소 처리 및 reporting 매핑 |
| 사용자 참조 | **승인:** `users.openId VARCHAR(64)` 논리 참조; 물리 FK 없음; Root 애플리케이션 검증 | openId 변경·사용자 비활성화·비식별화 시 logical link 처리, reconciliation/audit 세부 |
| 도메인/원자성 | **승인:** Root MySQL 단일 업무 트랜잭션·고정 잠금 순서; Merchant/Consumer/Root Core 논리 책임 분리 | 실제 Root 내 테이블·API 소유·쓰기 경로 설계는 staging 증빙/별도 Go 전까지 미구현 |
| Ledger 보존 | **승인:** `coupon_ledger_entries` 최소 5년 이상, 영구/준영구 기본; 역분개 append-only | 암호화/백업·아카이브 저장 위치와 검증/법적 hold 절차 |
| Outbox/Inbox/idempotency | **승인:** 90일 active 보존 후 archive/cleanup | terminal 시각 기산의 구현, archive/tombstone 최소 필드, 오래된 replay 거부, HMAC keyVersion lifecycle |
| 거래·회계 적용 범위 | 운영 하위원장 기준 | `coupon_redemption_transactions` 기간, 플랫폼 프로모션 event별 승인 예산, 공식 회계 분류와 장부 연계 |
| Merchant ID 연결 | 미결; 자동 병합 금지 | 명시적 확인 근거, 검증·동의·cardinality·계정 양도/분쟁 정책 |

## 6. 안전 경계와 다음 게이트

사용자가 §2.2, §3.2, §4의 운영 기준을 승인했지만 이는 코드·DDL·migration 승인이나 staging Go가 아니다. Track B의 5개 격리 증빙 미확인 상태와 staging write **NO-GO**는 그대로 유지된다. 물리 격리 증빙 제출·검토와 별도 Go 승인 전까지 Root 스키마 편입, Drizzle/SQL 작성, DDL, migration, fixture/data write, 외부 sink 연결, production cutover 및 배포를 진행하지 않는다.

이번 수정은 문서와 TODO 추적만 변경한다. 실제 DB metadata/row 조회, DB 접속, 코드·schema·SQL·설정 변경, 테스트/빌드 실행, secret-value 열람, 외부 network/API 호출, provisioning은 하지 않는다.
