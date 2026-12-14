# API 계약 참고: 실제 tRPC, 외부 OpenAPI 초안, 미구현 영역

기준 커밋 `4a2952682cdf7ddf89ff8c2b58dfcba8431ea958`. 이 문서는 현재 사업자앱 저장소 코드와 계약문서를 대조합니다. 실제 내부 API와 외부 OpenAPI 계약을 섞지 않습니다.

## 세 종류를 구분하세요

1. **실제 내부 API:** Express `/api/trpc`에 마운트된 인증 tRPC `appRouter`. procedure명은 `business.accounts.stores.list`처럼 표시합니다. query/mutation은 tRPC 호출 종류이며, 각각 별도 REST `/v1/...` endpoint가 있다는 뜻이 아닙니다.
2. **외부 REST 계약 초안:** `docs/openapi-business-v1.yaml` 및 `client/src/api/client.ts`의 `/v1/...` 경로. 기본 server URL은 `https://api.example.com` placeholder이며 이 저장소의 Express router에 같은 REST handler가 있다고 확인되지 않았습니다.
3. **브라우저 Mock:** `Home.tsx` demo DB/localStorage 및 `client/src/api/localMockAdapter.ts`. 둘 다 브라우저 안에서 동작하며 별도 Mock HTTP API server가 아닙니다.

## 요청하신 API별 상태

### 사업자별 매장 목록

**구현됨: 내부 tRPC** `business.accounts.stores.list` query. 선택 input `{accountPublicId?: UUID}`; 사용자가 접근할 수 있는 계정 매장만 반환합니다. 핵심 응답 필드는 매장 `publicId`, `accountPublicId`, 이름·업종, 지역·주소, 지도/좌표·검색반경·운영상태와 권한 플래그입니다. OpenAPI에 해당 매장 목록 REST path는 없습니다.

### 매장 상세 조회

**전용 매장 detail procedure는 미확인/미구현.** `business.accounts.detail({accountPublicId})`는 사업자 계정 상세이지 특정 매장 상세가 아닙니다. 매장 목록 응답의 필드로 정보를 얻거나, 중앙 API에 `stores/{storePublicId}` detail API를 별도 정의해야 합니다.

### 매장 등록

**구현됨: 내부 tRPC** `business.accounts.stores.create` mutation. 입력 예:

```json
{
  "accountPublicId": "<account-uuid>",
  "idempotencyKey": "<unique-request-key>",
  "name": "예시 매장",
  "category": "카페",
  "businessType": "카페·디저트",
  "province": "서울특별시",
  "district": "강남구",
  "dong": "역삼1동",
  "dongCode": "<행정동 코드>",
  "roadAddress": "<도로명 주소>",
  "detailAddress": "<선택 상세주소>",
  "storePhone": "<선택 매장 전화>",
  "searchRadiusKm": 5
}
```

필수 계정 권한과 행정동 코드를 검사합니다. 성공 응답은 `{ "publicId": "<store-uuid>", "name": "예시 매장", "accountPublicId": "<account-uuid>" }` 형태입니다. 사업자번호·전화·상세주소는 내부적으로 암호화 저장되는 민감값입니다. REST 매장 생성 endpoint는 OpenAPI에 없습니다.

### 매장 수정

**구현됨: 내부 tRPC** `business.accounts.stores.update` mutation. `storePublicId`와 바꿀 필드의 부분집합을 받고 `{ok:true, storePublicId}`를 반환합니다. 매장명·업종·주소·지도·반경 등을 수정할 수 있고 민감 필드 변경은 manager 권한을 더 요구합니다. 전용 매장 상세 API는 없습니다.

### 매장 전환

**전용 서버 API 없음.** Live UI에서 현재 선택 `liveStorePublicId`를 React state로 바꾸며, 계정 매장 목록에서 접근 가능한 매장을 선택합니다. 데모 UI는 selectedStoreId를 browser localStorage에 저장합니다. 이 선택 상태는 현재 기본 매장 설정/전환 REST endpoint가 아니며, 브라우저 state 외 서버 영속화는 확인되지 않았습니다.

### 쿠폰 생성

**구현됨: 내부 tRPC** `business.coupons.create` mutation. 예:

```json
{
  "storePublicId": "<store-uuid>",
  "idempotencyKey": "<unique-request-key>",
  "title": "예시 쿠폰",
  "description": "매장 방문 시 사용",
  "couponType": "discount",
  "discountMode": "amount",
  "discountValue": 1000,
  "originalPrice": 5000,
  "serviceGift": "",
  "startsOn": "2026-10-21",
  "endsOn": "2026-11-20",
  "quantity": 100,
  "distributionMultiplier": 3,
  "targetRegions": ["<행정동 코드>"],
  "targetGender": "all",
  "targetAges": [],
  "radiusKm": 5,
  "mediaAssetPublicIds": []
}
```

성공 응답은 `{ "publicId": "<coupon-uuid>", "replayed": false }`. DB 상태는 `draft`로 시작합니다. 이 API는 쿠폰을 자동 승인하지 않습니다.

### 쿠폰 수정

**일반 coupon update mutation 미확인/미구현.** Home Demo에서의 수정은 localStorage 목업입니다. 외부 OpenAPI에도 일반 coupon update path가 없습니다. 중앙 API에 수정 필드·권한·수정 가능 상태를 별도 정의해야 합니다.

### 쿠폰 검토 요청·관리자 승인/반려

**쿠폰 전용 review request/approve/reject 미확인/미구현.** 사업자 인증 제출 `business.accounts.submitVerification` 및 관리자 `business.accounts.reviewVerification({accountPublicId, decision:"verified"|"rejected", reason?})`는 구현돼 있지만 사업자 계정 인증 심사입니다. 쿠폰 심사와 혼동하지 마세요.

### 쿠폰 발행·중지

**구현됨: 내부 tRPC** `business.coupons.setStatus` mutation. 예:

```json
{
  "storePublicId": "<store-uuid>",
  "couponPublicId": "<coupon-uuid>",
  "status": "active"
}
```

성공 응답은 `{ "ok": true, "status": "active" }`. 실제 내부 enum은 `active | paused | ended | closed`. 활성화는 사업자 인증 verified, 가능한 상태 전이, 기간·잔여량 및 `meetup`일 경우 유효한 매장 membership 등을 확인합니다. 별도 “승인”이나 “발행 API”가 아니라 상태 변경입니다.

### 소비자용 쿠폰 목록·상세 조회 (읽기 전용)

**소비자 공개 endpoint/DTO는 미확인/미구현.** `business.coupons.list`는 로그인 사업자의 store 권한에 제한된 목록입니다. 외부 OpenAPI의 `/v1/business/stores/{storeId}/coupons`도 사업자용 목록입니다. 공개 소비자 API로 사용하지 마세요.

중앙 API에서 새로 정의할 DTO 권고(아직 구현 아님): 공개 쿠폰/매장 ID, 제목·설명·혜택 표시 필드, 기간, 발행 상태/잔여 여부, 공개 이미지 URL, 사용 고지, 공개 매장명·카테고리·지역 요약·거리·지도 링크, 소비자 대상 적합성·받을 수 있는지 여부. 내부 account ID, 사업자등록증, 전화·PIN·암호문·스토리지 key, 상세 타깃/운영 메모는 소비자 응답에서 제외해야 합니다.

### 소비자 쿠폰 발급(받기)

**구현됨: 보호된 내부 tRPC mutation** `business.coupons.claim` (소비자 전용 namespace가 아니라 business router 안에 위치). 요청:

```json
{"couponPublicId":"<coupon-uuid>","idempotencyKey":"<unique-request-key>"}
```

응답 예:

```json
{"publicId":"<claim-uuid>","status":"available","replayed":false}
```

사업자 인증 상태, 쿠폰 active·기간·잔여량, 소비자 profile, 성별·연령·행정동·좌표 반경, 사업자와 소비자의 계정 관계, 쿠폰별 한국시간 월 1회 제한을 검사합니다. 인증은 protectedProcedure이므로 공개 익명 API가 아니며, 매장/쿠폰 검색·상세 read API를 대체하지 않습니다. 내 쿠폰함 목록·상세 query도 확인되지 않았습니다.

## 실제 내부 procedure 빠른 목록

- 계정: `business.accounts.list`, `detail`, `create`, `update`, `submitVerification`, `reviewVerification`.
- 매장: `business.accounts.stores.list`, `create`, `update`, `setOperatingStatus`, `setActive`, `members.list/add/remove`.
- 자산: `business.assets.list`, `certificate`, `upload`, `setPrimary`, `remove`.
- 쿠폰: `business.coupons.list`, `create`, `setStatus`, `claim`, `pinStatus`, `setPin`, `redeem`, `redemptionHistory`, `claimsForStore`.
- 소비자 프로필: `consumer.profile.me`, `consumer.profile.save`.
- 사업자 dashboard summary: `business.dashboard.summary`.

이들은 tRPC procedure입니다. 목록에 별도 route/API가 없는 이름, 예컨대 consumer coupon listing, coupon update/review, store detail/switch를 추가로 있는 것처럼 해석하면 안 됩니다.

## 외부 OpenAPI 계약 초안에 실제 선언된 경로

`docs/openapi-business-v1.yaml`에서 확인되는 주요 REST 계약은 다음과 같습니다.

- `GET/POST /v1/business/stores/{storeId}/coupons`
- `PATCH /v1/business/stores/{storeId}/coupons/{couponId}/status` (`active`/`paused`)
- `POST /v1/business/stores/{storeId}/coupons/{couponId}/close`
- `GET /v1/business/stores/{storeId}/coupon-usages`
- `POST /v1/business/stores/{storeId}/pin/verify`
- `POST /v1/business/stores/{storeId}/coupon-redemptions`
- `GET /v1/business/accounts/{accountId}/subscription`
- `GET /v1/business/stores/{storeId}/partner-settlements`
- `POST /v1/notifications/sms`, `POST /v1/notifications/alimtalk`

공통 계약은 BearerAuth와 일부 mutation의 `Idempotency-Key`를 선언합니다. 예제 origin은 `https://api.example.com`입니다. 이 목록에는 매장 CRUD/switch, 쿠폰 update/review/approve, 소비자 coupon list/detail/claims 경로가 없습니다. 이 external contract의 DTO 이름도 내부 tRPC와 상이합니다. 따라서 중앙 server와 연결하기 전 canonical DTO 및 변환 계약을 정해야 합니다.

## 환경변수

ZIP 루트의 `.env.example`과 `.env.production.example`에는 변수명·설명만 있고 값은 모두 비어 있습니다. 실제 DB·OAuth·암호화·service API·SMS credentials는 포함하지 않습니다. 브라우저로 빌드되는 `VITE_*` 변수는 공개되는 값이므로 비밀을 넣지 마세요.
