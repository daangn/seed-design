# @seed-design/lynx-react-tabs

## 1.2.0

### Minor Changes

- 2c85259: 선택 값이 바뀌면 이전·새 선택 Trigger와 Content만 다시 렌더링합니다. Trigger와 Content는 선택 값을 context 대신 `useTabs`가 반환하는 `valueStore`·`visualValueStore`로 구독하므로, 탭 수가 늘어도 선택 한 번의 렌더링과 commit 수가 늘지 않습니다. Content는 trigger 측정값이 바뀔 때도 다시 렌더링하지 않습니다. `useTabsContext`는 계속 `value`와 `visualValue`를 반환합니다.

### Patch Changes

- Updated dependencies [7264615]
  - @seed-design/lynx-react-use-controllable-state@1.1.0

## 1.1.8

### Patch Changes

- b61c250: `Tabs`가 마운트된 채 숨겨진 화면에 있을 때 목록이 숨겨진 동안 trigger가 보고한 폭 0으로 마지막 측정 폭을 덮어쓰지 않습니다. 화면이 다시 보일 때 Indicator가 잠깐 사라지거나 목록이 처음 위치에서 보였다가 선택한 탭으로 옮겨 가는 깜빡임이 없습니다.
- Updated dependencies [494760c]
  - @seed-design/lynx-react-use-press-tap@1.0.3

## 1.1.7

### Patch Changes

- 80a2b62: Lynx `Tabs`와 `ChipTabs`에서 빠르게 스와이프하거나 페이지가 넘어가지 않고 되돌아올 때 Indicator와 활성 탭 표시가 현재 페이지와 어긋나던 문제를 수정합니다.

## 1.1.6

### Patch Changes

- 4668094: Android에서 Lynx `Tabs`·`ChipTabs`가 처음 표시될 때 선택한 탭으로 스크롤하지 못하고 처음 위치에 남던 문제를 수정합니다. native scroll-view가 내용 크기를 알기 전에 호출한 스크롤이 무시되면, 뒤이어 오는 `contentsizechanged`에서 현재 위치가 목표와 다를 때 같은 위치로 다시 스크롤합니다.

## 1.1.5

### Patch Changes

- ff6b57b: Lynx `Tabs`를 스와이프할 때 Indicator가 손가락을 따라오지 못하고 페이지가 넘어간 뒤에야 이동하던 문제를 수정합니다. 이제 pager가 페이지 사이에 있는 동안에는 Indicator transition을 끄고 스와이프 위치를 바로 반영하며, 페이지에 닿으면 기존 transition으로 돌아갑니다. Trigger를 눌러 이동할 때의 transition은 그대로입니다.

## 1.1.4

### Patch Changes

- 989f038: Tabs·ChipTabs가 처음 표시될 때 trigger마다 폭 측정을 따로 반영해 trigger 수만큼 Main Thread commit을 보내던 문제를 수정합니다. 모든 trigger가 측정되기 전에는 선택·표시 중인 trigger까지의 폭이 바뀔 때만 `triggerRects`에 반영하고, 측정이 끝나면 남은 폭을 한 번에 반영합니다. 측정이 끝난 뒤의 폭 변경은 이전처럼 바로 반영합니다. `@lynx-js/react` 0.125.0에서 trigger 8개인 Tabs의 mount commit이 39회에서 21회로, ChipTabs는 21회에서 9회로 줄어듭니다.

## 1.1.3

### Patch Changes

- 582d25b: Lynx 컴포넌트의 첫 표시와 상호작용에서 화면에 반영할 변경 없이 반복되던 렌더링과 커밋을 줄입니다.
  
  - `Tabs`·`ChipTabs`의 초기 레이아웃, `AppBar`의 너비 측정, `SegmentedControl`의 항목 등록, `Slider`의 값 변경에서 불필요한 하위 갱신을 줄입니다.
  - `Avatar`·`ImageFrame`의 이미지 로드 및 실패 상태가 중복 반영되는 문제를 수정합니다.
  - `ReactionButton`과 `AttachmentDisplay`·`AttachmentInput`의 항목 액션에서 눌림 피드백에 중복되던 상태 갱신을 줄입니다.

## 1.1.2

### Patch Changes

- 6c1fa1f: Lynx 컴포넌트에서 같은 props와 측정값으로 반복하던 main-thread 전송과 하위 파트 렌더링을 줄입니다.
- Updated dependencies [6c1fa1f]
  - @seed-design/lynx-react-use-press-tap@1.0.2

## 1.1.1

### Patch Changes

- 35d7ec1: Lynx `Tabs`를 `display: none`으로 숨겼다가 다시 표시하면 indicator가 폭 0인 채로 왼쪽 끝에서 선택된 탭 위치까지 애니메이션되던 문제를 수정합니다. trigger 폭이 측정되지 않은 동안에는 indicator를 숨기고, 측정값이 다시 들어오는 순간에는 애니메이션 없이 제자리에 나타납니다. `useTabsIndicator`는 이 상태를 `isMeasured`로 반환합니다.
- 4b1d559: `@lynx-js/react` peer dependency 하한을 `>=0.100.0`에서 `>=0.117.0`으로 올려 Lynx 패키지 전체와 맞춥니다.
- 35d7ec1: Lynx `Tabs`를 `display: none`으로 숨겼다가 다시 표시하면 탭 목록이 첫 번째 탭부터 선택된 탭까지 스크롤 애니메이션되던 문제를 수정합니다. trigger 폭이 측정된 직후의 정렬은 첫 렌더와 숨김 복구 모두 애니메이션 없이 선택된 탭 위치로 바로 이동하고, 선택된 탭 앞의 trigger 폭이 측정되지 않은 동안에는 자동 스크롤하지 않습니다.
- Updated dependencies [4b1d559]
  - @seed-design/lynx-react-use-controllable-state@1.0.1
  - @seed-design/lynx-react-use-press-tap@1.0.1

## 1.1.0

### Minor Changes

- 829ba81: Lynx 컴포넌트가 콘텐츠의 안전 영역을 유지하면서 배경과 스크롤 영역을 화면 가장자리까지 확장할 수 있도록 지원합니다.
  
  - `Tabs`, `ChipTabs`, `PageBanner`, `AttachmentInput`, `AttachmentDisplay`에 기본값이 `false`인 `extendSafeAreaX` 옵션을 추가합니다.
  - `Tabs.List`의 `viewportInsets`로 선택한 탭을 안전 영역 안에 정렬할 수 있습니다.
  - `ImageFrame`의 Safe Area bleed에 따라 Floater의 시작·끝·중앙 위치를 보정합니다.
  - Attachment Display Field Registry snippet을 최신화하면 `controlProps.extendSafeAreaX`로 첨부 목록을 확장할 수 있습니다.
  
  React와 동일한 `placement`, `offsetX`, `offsetY`, `zIndex`를 지원하는 `Float`를 추가합니다. `ImageFrameFloater`는 `Float`를 조합하며 기존 기본 간격과 Safe Area 보정을 유지합니다.

## 1.0.0

### Major Changes

- a684488: (BREAKING CHANGE: `@seed-design/lynx-react`, `@seed-design/lynx-css`, 직접 설치한 모든 `@seed-design/lynx-react-*` 패키지를 함께 `^1.0.0`으로 올리고 [SEED Lynx 1 업그레이드 가이드](https://seed-design.io/lynx/updates/upgrade/v1)에 따라 코드를 수정해야 합니다.)
  
  SEED Lynx 패키지를 `1.0.0`으로 출시하고, 이후 버전부터 semver에 따라 호환성을 안내합니다.
  
  - 기존 코드의 수정이 필요한 변경은 major 버전으로, 기존 사용법을 유지하는 기능 추가는 minor 버전으로, 오류 수정은 patch 버전으로 배포합니다.

### Minor Changes

- eb01c01: SEED 스타일 없이 탭 목록과 콘텐츠를 조합할 수 있는 `@seed-design/lynx-react-tabs`를 추가합니다.
  
  - `Tabs.Root`·`Tabs.List`·`Tabs.Trigger`·`Tabs.Content`·`Tabs.Indicator`·`Tabs.Carousel`·`Tabs.CarouselCamera`를 제공합니다.
  - `value`·`defaultValue`·`onValueChange`로 선택값을 관리하고, `Tabs.Trigger`의 `disabled`로 해당 탭 선택을 막을 수 있습니다.
  - `Tabs.List`의 `scrollAlign`으로 선택된 탭의 스크롤 정렬을 지정하며, `Indicator` 위치와 carousel 페이지를 선택값에 맞춰 동기화합니다.
  - `useTabs`·`useTabsContext`·`useTabsTriggerContext`·`useTabsCarouselContext` 등 상태 hook을 제공합니다.

### Patch Changes

- 7dae990: Lynx `Tabs`를 스와이프할 때 Android logcat에 `illegal css key` 오류가 반복되던 문제를 수정합니다.
  
  - Headless `Tabs.Indicator`는 `--tabs-indicator-x`·`--tabs-indicator-width` 변수 대신 inline `transform`·`width`(px)로 위치와 폭을 지정합니다.
- Updated dependencies [d8228c3]
- Updated dependencies [bc976a5]
- Updated dependencies [a684488]
  - @seed-design/lynx-react-use-press-tap@1.0.0
  - @seed-design/lynx-react-use-controllable-state@1.0.0
