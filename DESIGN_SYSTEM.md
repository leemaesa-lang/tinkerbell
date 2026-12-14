# Consumer 디자인 시스템 기준

이 문서는 Consumer UI의 영구 디자인 표준이다. 새로운 화면/컴포넌트뿐 아니라 CSS 회귀 수정에도 이 규격을 적용한다. 이 기준은 Consumer 전용이며 Merchant/Admin 화면, 테스트 fixture, 샘플 문자열에는 적용하지 않는다. 공통 토큰과 최종 Consumer 기본 규칙은 `consumer/client/src/global.css`에 두고, `main.tsx`에서 기존 `index.css` 다음에 import한다. 기능/화면 구조보다 공통 규격이 우선하되, 예외는 접근성·콘텐츠 의미를 훼손하지 않는 구체적 컴포넌트 규칙으로 한정한다.

## 사전 확인 의무 (코드 편집 전에 매번 수행)

1. 승인된 `plan.md`와 `TODO.md`, 루트 및 상위 `AGENTS.md`, 대상 파일의 현재 상태를 먼저 읽는다. 작업 트리의 기존 수정은 소유자를 추정해 초기화·정리·stage·commit하지 않는다.
2. 작업 범위, 컴포넌트 구조, 실제 로드되는 authored CSS 및 inline style을 조사한다. CSS 선언의 글꼴 크기만 검색하는 데 그치지 말고 cascade/import 순서, 미디어 쿼리, 화면에서 보이는 문자열인지 여부, SVG·아이콘·장식 glyph인지 확인한다. fixtures와 Merchant/Admin 스타일은 별도 범위 승인 없이 변경하지 않는다.
3. Home 쿠폰 카드를 다루면 `Home.tsx` markup/상태/정렬 동작은 읽기만 한다. 쿠폰 전용 CSS와 styling regression tests로 해결한다. 전역 reset, 무차별 universal selector, 모든 하위 요소의 font-size 강제처럼 아이콘 크기나 제목 위계를 무너뜨리는 override는 금지한다.
4. 변경 직전 기존 보존 계약(특히 모임 전체화면의 스크롤 body 및 flex-docked footer, PWA `beforeinstallprompt`/노출 시점, MyPage 앱 설치 메뉴 부재)을 확인하고 테스트에 반영한다. 모임 전체화면 body에 80–90px 빈 spacer를 새로 만들지 않는다.
5. 변경 뒤에는 범위 밖 파일을 건드리지 않았는지 확인하고, 수정한 스타일에 맞는 회귀 테스트를 실행한다. CSS 변경이 모바일 줄바꿈/overflow에 미치는 위험을 검토한다. 사용자 승인 없이 배포/패키징, installer 실행, DB/API 변경 또는 commit을 하지 않는다.

## 표시 텍스트와 위계

- Consumer에서 사용자가 읽는 문자열의 최종 글자 크기는 최소 14px이다. 메타 정보·라벨·보조 문구·칩·배지·placeholder·버튼·오류/상태 메시지도 포함한다.
- 본문 및 상호작용 텍스트는 14–15px, 제목은 15–16px, 주요 타이틀과 가격은 16–18px 범위로 정한다. 계층은 색상, 굵기, 간격, 줄바꿈·ellipsis로 보완한다.
- 아이콘 glyph, SVG의 `width`/`height`, 이미지 크기와 순수 장식 기호는 글자 최소 규칙 대상이 아니다. 실제 단어가 포함된 badge/label은 아이콘이 함께 있어도 텍스트 기준을 따른다.
- 작은 화면에서 긴 문자열은 `min-width: 0`, `overflow: hidden`, `text-overflow: ellipsis`, 적절한 줄바꿈으로 다룬다. 글씨를 다시 작게 하여 잘림을 숨기지 않는다.

## 기본 시각 규격

- 기본 텍스트는 진한 중립색, 보조는 충분한 대비의 중립 회색, 주요 강조는 Consumer 오렌지 `#FF6B35` 계열을 쓴다. 페이지 배경은 밝은 중립색, 기본 표면은 흰색을 쓴다.
- 카드 표면은 흰색 배경, `1px solid #f0f0f0` 테두리, 12–14px radius를 기본으로 한다. 그림자와 강조 배경은 계층이 필요한 경우에만 최소한으로 사용한다.
- 칩/필터는 최소 높이 36px의 pill(999px radius), 텍스트 14px 이상으로 한다. 한 줄 탭은 사용할 수 있는 폭을 균등 분배하고, 선택 상태는 대비되는 배경/테두리/굵기로 구분한다.
- PWA 설치 및 홈 프로모션 배너는 12–14px radius, 14px 이상 텍스트, 명확한 동작 버튼을 사용한다. PWA 설치 이벤트 수신·노출 timing과 MyPage 설치 메뉴 부재는 이 시각 규격의 대상이 아니며 기존 동작을 보존한다.

## 홈 쿠폰 행 규격

Consumer Home 쿠폰 행은 최소 112px 높이, 흰색 표면, `1px solid #f0f0f0` 경계와 12–14px radius를 쓴다. 여백은 세로 14px·가로 16px, 대표 이미지는 84×84px·10px radius·`object-fit: cover`로 한다. 매장명은 14px 이상, 쿠폰 제목은 15–16px 한 줄 ellipsis, 가격은 16px 이상 bold로 한다. CTA는 38–40px 높이, 14px 이상 semi-bold이며 축소되거나 줄바꿈되지 않게 한다. 가격 및 CTA는 좁은 폭에서도 겹치지 않게 CSS grid/flex로 배치한다.

홈 쿠폰 정렬은 `[거리순] [할인순] [인기순] [마감순]`의 네 개 균등 폭 탭, 14px 텍스트를 유지한다. 첫 진입 기본 선택은 거리순이다. 이 동작을 정하는 Home 컴포넌트는 디자인 규격 변경을 이유로 수정하지 않는다.

## 구조 및 회귀 금지선

- Consumer 전역 공통 규칙은 `global.css`에 두며 `index.css` 뒤에서 로드한다. 기존 상세/기능 CSS는 공통 기준에 맞춰 필요한 부분만 구체적으로 보정한다.
- 홈 쿠폰 markup/데이터/정렬은 `consumer/client/src/pages/Home.tsx`가 소유하지만, 이 작업 범위의 시각 변경은 쿠폰 CSS와 스타일 테스트만 사용한다.
- 모임 전체화면 생성 modal은 전체 높이 frame, 독립 스크롤 body, flex-docked footer를 보존한다. modal body 하단에 80–90px 고정 빈 공간을 두지 않는다.
- PWA의 공용 설치 배너 및 `beforeinstallprompt` 수신/설치 흐름은 유지한다. MyPage에는 설치 카드/메뉴가 없어야 한다.
- CSS 회귀 테스트는 이 표준의 핵심 치수·타이포그래피, import 순서와 보존 계약을 검증한다. CSS 문자열 검증만으로 실제 cascade/시각 결과가 보장되지 않으므로 필요하면 모바일 viewport에서 렌더링을 확인한다.
