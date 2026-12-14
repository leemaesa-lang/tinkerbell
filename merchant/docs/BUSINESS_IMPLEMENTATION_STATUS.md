# 사업자 앱 구현 현황 (소스 기준)

기준일: 2026-10-20. 코드를 읽어 확인한 상태이며 사용자 인터페이스를 운영 서버에서 실제 제출·승인한 결과를 의미하지 않습니다. 이 프로젝트에는 Live tRPC 경로와 브라우저 목업 경로가 함께 있으므로 각 항목에서 구분합니다.

## 가입, 매장 등록과 매장 권한

- **사업자 가입 화면:** 현재 `client/src/main.tsx`는 `Home.tsx`를 렌더합니다. `Home.tsx`에는 사업자 계정 생성 mutation을 호출하는 가입 폼/제출 흐름이 확인되지 않았습니다. 미인증 기본 로그인 화면은 Manus OAuth 시작 버튼이며 사업자 셀프 가입 폼이 아닙니다.
- **계정 생성 서버:** `business.accounts.create` tRPC mutation은 로그인된 사용자에 대해 구현돼 있습니다. `businessName`만 필수이고 대표자명·사업자번호·전화는 선택입니다. 매장 정보나 쿠폰 PIN은 입력에 포함되지 않습니다. 생성 사용자는 계정 `owner`가 되며 인증 상태는 `unverified`입니다. 단, 서버 mutation이 있다는 것과 가입 UI가 완성돼 연결됐다는 것은 다릅니다.
- **가입 후 신규 매장 등록:** `business.accounts.stores.create`는 `accountPublicId`가 필요한 별도 보호 mutation입니다. 코드에서 계정이 없으면 매장 등록을 진행할 수 없게 처리합니다. 매장 등록과 계정 가입을 한 폼으로 결합하지 않았습니다. Live UI에 매장 추가 흐름은 있으나 계정 생성→첫 매장 등록 end-to-end self-service 화면은 확인되지 않았습니다.
- **매장 생성 필드:** 필수는 매장명, `category`, `businessType`, 시도·시군구·행정동 이름과 `dongCode`, 도로명 주소, 계정 공개 ID, 요청 멱등성 키입니다. 사업자번호·매장 전화·상세 주소·우편번호·좌표·네이버/구글 지도 URL은 선택입니다. 반경 기본값은 5km, 서버 허용 범위는 정수 1~50km입니다.
- **다중 매장:** 한 사업자 계정에 여러 매장을 저장할 schema 및 서버 `stores.list/create/update/setActive/setOperatingStatus` 절차가 있습니다. Live UI는 매장 목록에서 선택할 수 있습니다. 현재 선택된 Live 매장 ID는 React 메모리 상태입니다. 기본 선택/선택 이력의 서버 영속화는 확인되지 않았습니다. Demo 선택은 `tinkerbell-business-mock-v1` localStorage에 기록됩니다.
- **매장별 분리:** 실제 store는 사업자 계정 외래키 및 고유 `storePublicId`를 가집니다. 쿠폰은 accountId와 storeId를 저장하고 목록·수정 시 서버가 매장 접근권한을 검사합니다. 매장별 category와 businessType은 저장합니다. Demo의 세부 sector/major taxonomy는 Live DB에 그대로 저장된다는 증거가 없습니다.
- **광고비:** Mock 거래 일부는 storeId별 목록 필터를 보이나 합계/잔액은 전역 목업 값입니다. 실제 서버 schema에서 매장별 광고비·잔액 원장이나 분리 API는 확인되지 않았습니다. 매장별 쿠폰 분리는 구현됐지만 매장별 광고비 분리가 같은 수준으로 구현됐다고 말할 수 없습니다.
- **사업자/매장 권한:** 계정 멤버 역할은 owner/admin/operator/viewer, 매장 멤버는 manager/operator/viewer입니다. 서버 `requireAccountManager`와 `requireStoreAccess`가 로그인 사용자·계정·매장·read/write/manage 권한을 검사합니다. `reviewVerification`은 `users.role === admin`인 관리자만 호출할 수 있습니다. 화면의 매장 선택이나 버튼 숨김만으로 권한을 보장하지 않습니다.

## 등록증, 전화, 주소와 매장 사진

- **사업자등록증:** Live 등록 폼에서 파일 하나를 선택할 수 있습니다(PDF/JPEG/PNG, 클라이언트 8MB 제한). 매장 텍스트 저장 후 별도 자산 업로드 절차로 서버 저장소에 올립니다. 매장 생성 입력에서 필수는 아니지만 사업자 인증 제출 때 유효한 등록증 asset과 사업자번호가 요구됩니다. UI는 파일명을 보여 주지만 등록증 내용 미리보기 query를 호출하는 화면은 확인되지 않았습니다. `business.assets.certificate` 서버 query는 존재하나 Home의 사용은 확인되지 않았습니다. Mock 경로의 등록증은 파일명 수준이며 서버 업로드·검증이 아닙니다.
- **매장 전화번호:** 매장 정보의 선택 입력입니다. 서버에서 `stores.phoneCiphertext`로 암호화 저장하고 응답에서는 권한에 따라 마스킹하거나 감춥니다. 사업자 계정의 연락처와 매장 연락처는 별도 필드입니다.
- **도로명 주소:** Live UI는 Kakao/Daum Postcode 위젯에서 주소를 선택해 도로명 주소/우편번호/지역 코드를 채웁니다. 시도·시군구·행정동 선택도 제공됩니다. 전용 서버 지오코딩/도로명검색 API는 확인되지 않았습니다. 좌표는 선택 입력이며 소비자 검색 반경 계산은 매장·소비자 좌표가 모두 필요합니다. 법정동코드·지번주소를 별도 영속 필드로 보관하는 것은 확인되지 않았습니다.
- **매장 사진 여러 장:** Live 폼에서 여러 사진 파일 선택이 가능하고 사진 한 장당 클라이언트 5MB 이하 JPEG/PNG/WebP 제한이 있습니다. 각 파일은 별도 `business.assets.upload` 호출로 저장됩니다. 대표 지정과 목록 숨김(soft delete) 기능이 있습니다. 서버에 총 사진 수 제한은 확인되지 않았습니다. Demo의 최대 8장 제한은 Mock UI 동작이므로 Live 정책으로 보면 안 됩니다.
- **자산 저장:** 파일 바이트는 관리형 저장소에, 유형·파일명·MIME·용량·대표 여부·표시순서 등은 `business_store_assets`에 둡니다. 증명서는 암호화 업로드하며 소비자용 public media URL resolver는 확인되지 않았습니다. 제거는 soft delete이고 저장소 객체의 실제 물리 삭제/보존 주기는 확인되지 않았습니다.

## PIN과 사업자 인증 흐름

- 계정·매장 가입 mutation에 쿠폰 PIN은 없습니다. PIN 설정은 별도 `business.coupons.setPin` 작업입니다.
- PIN은 4~6자리 숫자로 해시 저장되고 실제 PIN을 조회 응답으로 돌려주지 않습니다. 오류 횟수 제한이 있습니다.
- 사업자 인증과 쿠폰 검토는 다른 흐름입니다. 계정 검증 상태는 `unverified → pending → verified | rejected`입니다. 인증 제출에는 등록증 asset과 사업자번호가 요구되고, 별도의 관리자 `reviewVerification`이 결과를 기록합니다.

## 쿠폰 생성·수정·검토·발행 상태

- **실제 Live server 상태:** 쿠폰 상태는 `draft | active | paused | ended | closed`입니다. 생성은 `draft`로 시작합니다. `setStatus(active)`는 verified 사업자, 유효 기간, 잔여 수량 등을 확인하고 상태 전이를 제한합니다. `paused`에서 재활성화는 허용되는 경우가 있습니다. 기간이 지나면 claim/redeem은 거절되나 자동 상태 정리 job은 확인되지 않았습니다.
- **쿠폰 검토 승인/반려:** 쿠폰별 `review request`, `approve`, `reject` 프로시저·상태·관리자 화면은 확인되지 않았습니다. 관리자 권한의 사업자 인증 심사는 구현돼 있지만 쿠폰 승인과 동일하지 않습니다. `active` 상태 변경을 쿠폰 심사 승인으로 부르면 안 됩니다.
- **쿠폰 수정:** Home의 Mock 폼에서 로컬 값을 수정할 수 있습니다. Live `business.coupons`에는 `create`, `list`, `setStatus`가 있으나 일반 쿠폰 update/detail mutation은 확인되지 않았습니다.
- **외부 OpenAPI 계약:** `/v1/business/stores/{storeId}/coupons` GET/POST 및 `/coupons/{couponId}/status` PATCH, `/close` POST가 문서에 선언됩니다. 이는 `api.example.com`을 중앙 API로 교체하도록 남긴 외부 계약 초안이며 이 서버에서 구현된 REST handler가 아닙니다. 외부 계약의 생성은 draft, 상태 PATCH는 active/paused입니다. 문서 enum `expired`는 실제 DB `ended`와 다릅니다.

## 쿠폰 종류와 데이터 필드

DB와 Live 쿠폰 입력은 `couponType` enum `special`, `discount`, `trial`, `hq_free`, `meetup`를 허용합니다. 공통 필드는 `title`, `description`, `couponType`, `discountMode`, `discountValue`, `originalPrice`, `serviceGift`, `startsOn`, `endsOn`, `quantity`, `distributionMultiplier`, `targetRegions`, `targetGender`, `targetAges`, `radiusKm`, `mediaAssetPublicIds`, `status` 등입니다. DB에는 특가 마감시각·체험단 리뷰 미션·HQ 상품명과 배송 수량 같은 세부 필드가 없습니다.

| 유형 | 확인된 Live/DB 공통 지원 | Demo 폼의 추가 전용 필드 | 참고 |
|---|---|---|---|
| 일반 할인 `discount` | 할인 모드(rate/amount/service), 할인값·정상가·혜택 문구, 기간·수량·지역·반경·대상 조건·이미지 asset ID | 일반 할인 문구/가격 | 사업자 UI 구현이며 소비자 공개 카탈로그 API가 확인된 것은 아님 |
| 특가 `special` | enum 및 공통 쿠폰 생성 필드 | 할인 금액·1/2일 기간·마감시각 | 특가 전용 마감시각은 Live DB/API에 저장되지 않음 |
| 체험단 `trial` | enum 및 공통 쿠폰 필드; 체험단 캠페인은 별도 Live API/테이블 | 제공 혜택·모집인원·리뷰 채널·리뷰 미션 | 캠페인 데이터와 mock 쿠폰 세부 필드가 자동으로 같은 것은 아님 |
| 무료 발송 `hq_free` | enum 및 공통 쿠폰 필드 | HQ 상품명·발송 수량 | Demo 전용 세부값과 실제 상품 배송 연동은 확인되지 않음 |
| 모임 상시 노출 `meetup` | enum, 활성 시 매장 정회원 구독 활성 확인 | Demo 안내·상시 광고 상태 | 월 정회원 구독 상태를 체크하는 서버 분기는 존재하나 PG 결제는 별도 확인 필요 |

외부 client REST 타입(`BusinessCoupon`)은 `id`, `discountType`, `startsAt`, `issueQuantity`, `imageUrl` 등 일반 쿠폰 형태로, Live DB/tRPC의 `publicId`, `couponType`, `discountMode`, `startsOn`, `quantity`, `mediaAssetPublicIds`와 다릅니다. 두 계약은 1:1 동일 구조가 아닙니다.

## 소비자 앱에서 표시하려면 필요한 데이터

**현재 소비자 전용 공개 쿠폰 목록/상세 API와 DTO는 확인되지 않았습니다.** 사업자용 `business.coupons.list`는 매장 권한이 필요한 내부 조회이고, 소비자용 list/detail API로 쓸 수 없습니다. 실제 쿠폰 이미지 공개 URL resolver도 확인되지 않았습니다.

향후 중앙 소비자 API의 제안 DTO에는 다음 공개 필드를 검토해야 합니다. 이는 현 구현이 아니라 제안입니다.

- 쿠폰: 공개 쿠폰 ID, 공개 매장 ID, 제목, 설명, 유형/혜택, 할인 표시를 계산할 필드, 이용 기간, 발행 가능/잔여 여부, 쿠폰 이미지 공개 URL 또는 asset reference, 대상 지역·반경의 소비자 표시 정보, 사용 안내/필수 고지.
- 매장 요약: 이름, 업종, 공개 대표 사진, 시·구·동 및 공개 주소 요약, 좌표/거리, 지도 링크, 영업 상태.
- 개인 쿠폰함 항목: claim 공개 ID, 쿠폰/매장 요약, 받은 시각, 유효기간, available/redeemed 상태와 사용 안내.
- 공개 응답에서 제외할 것: 사업자등록번호/등록증, 내부 account/store IDs, PIN, 암호문/스토리지 key, 매장 멤버 목록, 소비자 타깃 상세·PII.

## 발급 수량, 월 제한과 사용 처리

- `quantity`: 쿠폰의 기준 사용 수량으로 생성 시 `remaining=quantity`가 됩니다.
- `issuedCount`: 발급된 claim 개수입니다. `distributionMultiplier` 3~5 배수를 곱해 claim 허용 상한을 계산합니다. 자동 고객 탐색·실제 문자/푸시 발송은 이 계산으로 실행되지 않습니다.
- `remaining`: PIN 사용 시 줄어드는 사용 가능 수량입니다. claim 발급 시에는 줄지 않습니다. 마지막 remaining 사용이면 쿠폰 상태를 closed로 바꾸는 트랜잭션이 있습니다.
- **월 1회 제한:** 같은 소비자가 같은 쿠폰을 한국시간 기준 같은 월에 1회만 받도록 확인합니다. 모든 매장을 통합해 한 달 쿠폰 하나만 받는 규칙은 아닙니다. DB unique index와 요청 멱등성을 사용합니다.
- **기간:** `startsOn`/`endsOn`은 종료일 포함 기준으로 claim/redeem에서 한국 날짜를 검사합니다. 기간이 지나면 사용 거절되지만 배치가 자동으로 ended를 기록한다는 근거는 없습니다.
- **사용 완료:** PIN 검증 후 claim 상태·잔여량·redemption log가 트랜잭션으로 함께 변경됩니다. PIN 원문은 해시와 비교합니다. 동일 claim 중복 사용을 막습니다.
- **사용료:** 외부 계약 타입에 건당 1,000원 usageFee가 선언되지만 실제 tRPC redeem에서는 이 금액을 잔액에서 차감하지 않습니다. PG/예치금 처리 상태를 실제 연동된 것으로 표시하면 안 됩니다.

## 시험·보안·권한 제한

- 사업자별/매장별 조회는 서버에서 계정 멤버십 및 매장 멤버십 역할을 확인합니다. 쿠폰 생성·수정성 상태 변경·자산 접근도 해당 storePublicId 권한을 검사합니다.
- manager/admin 등 역할 별 권한은 앱의 표시 상태만으로 제한하지 않고 server procedure가 검사합니다. 관리자 쿠폰 승인 UI는 없습니다.
- 대표자명·사업자번호·전화·상세주소·예약 연락처·메모·채팅/문의 본문은 일부 컬럼에서 암호화 처리됩니다. 전화·사업자번호는 역할에 따라 마스킹됩니다.
- PIN 해시와 시도 제한이 구현돼 있습니다. 운영용 별도 암호화 키·DB/API credentials의 실제 값은 이 패키지에 없습니다.
- 테스트 파일은 client REST mock adapter, platform/auth, business-security 등을 다룹니다. 기본 `pnpm test`는 4개 파일 23개 통과이며 region-picker 테스트 파일은 Vitest include 설정에서 제외돼 있습니다.

## 관리/운영 기능의 빠진 부분

이 저장소에는 독립 관리자 대시보드 UI, 관리자 쿠폰 검토 queue, 쿠폰 승인/반려, 소비자 전용 매장/쿠폰 read API, 자동 타겟 발송 server, 실 PG/다날 결제, SMS/알림톡 provider 발송 구현, 매장별 광고비 원장 구현이 확인되지 않았습니다. 각각은 중앙 통합 프로젝트에서 별도 계약·권한·원장·이벤트 기준을 확정해야 합니다.
