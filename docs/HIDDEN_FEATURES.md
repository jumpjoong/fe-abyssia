# 숨김 처리된 기능 기록 (2026-11-25)

메인 화면을 새 교환소 디자인으로 교체하면서 아래 기능을 "삭제하지 않고" 숨겼다. 코드는 모두 남아 있으며 주석만 풀면 복원된다.

## 1. 채굴 탭 (HOME)
- 파일(그대로 유지): `app/_tabs/mining/*`, `styles/tabs/mining.scss`, `styles/tabs/mining-capsule.module.scss`
- 숨긴 위치: `components/TabBar.tsx`, `app/page.tsx`
- 복원 방법
  1. `components/TabBar.tsx`: `// { id: "HOME", ... }` 줄 주석 해제, 상단 `PickaxeIcon` import 주석 해제
  2. `app/page.tsx`: `MiningScreen` import 주석 해제
  3. `app/page.tsx`: 렌더 분기의 `currentTab === "HOME" ? (<MiningScreen />) :` 블록 주석(`/* ... */`) 해제
  4. 기본 탭을 채굴로 되돌리려면 `useState<TabId>("SHOP")` 을 `"HOME"` 으로 변경

## 2. 랭킹 탭 (RANKING)
- 파일(그대로 유지): `app/_tabs/ranking/*` 및 관련 스타일
- 복원 방법
  1. `components/TabBar.tsx`: `// { id: "RANKING", ... }` 줄과 `TrophyIcon` import 주석 해제
  2. `app/page.tsx`: `RankingScreen` dynamic import 주석 해제
  3. `app/page.tsx`: 렌더 분기의 `currentTab === "RANKING" ? (<RankingScreen />) :` 블록 주석 해제
- `TabId` 타입에는 4개 id(HOME/RESOURCES/RANKING/SHOP)가 그대로 남아 있다.

## 3. 기존 다중 선택 교환 UI
- 보관 위치: `app/_tabs/exchange/legacy/ExchangeScreenMulti.tsx` (컴포넌트명 `ExchangeScreenMulti`), 스타일 `styles/tabs/legacy/exchange-multi.scss`
- 현재 어디에서도 import 하지 않는다.
- 복원 방법: `app/page.tsx` 의 `ExchangeScreen` import 경로를 `@/app/_tabs/exchange/legacy/ExchangeScreenMulti` 로 바꾼다(또는 `ExchangeScreen.tsx` 내용을 교체).
  새 `styles/tabs/exchange.scss` 와 legacy 스타일은 전역 클래스(`.toast-*`, `.min-token-notice`, `.exchange-result`)가 겹치므로 둘을 동시에 import 하지 말 것.

## 4. 광고 슬롯
- 위치: `app/_tabs/mining/MiningScreen.tsx` 내부. 채굴 탭과 함께 숨겨져 있으며 별도 수정 없음. 채굴 탭 복원 시 함께 복원된다.

## 5. ABS → 자원 교환
- 새 교환소의 "ABS → 자원" 토글은 UI 자리표시자(비활성 + "준비 중" 배지)이다. 백엔드에 해당 API가 없다.
- API가 생기면 `ExchangeScreen.tsx` 의 토글 두 번째 버튼에서 `disabled`/배지를 제거하고 모드 상태를 추가해 구현한다.
