# @seed-design/react-floating

## 1.1.2

### Patch Changes

- d825769: Popover, Help Bubble, Help Bubble Tooltip, Menu, Navigation Menu, Select가 mount된 뒤 바뀐 `overflowPadding`을 위치에 반영하지 않고, Popover, Help Bubble, Help Bubble Tooltip이 바뀐 `flip` 배열을 반영하지 않던 문제를 수정합니다.
- d825769: 웹뷰 위 네이티브 바나 툴바처럼 `resize` 없이 safe area inset이 바뀌면 Popover, Help Bubble, Menu, Navigation Menu, Select가 이전 inset으로 위치를 잡아 네이티브 바와 겹치고, Snackbar가 피해야 할 영역과 겹치던 문제를 수정합니다.
- 53e7665: Help Bubble, Help Bubble Tooltip, Popover, Date Picker의 위치 추적을 수정합니다.
  
  - 닫히는 애니메이션이 끝날 때까지 기준 요소를 따라갑니다. 이전에는 닫히기 시작하는 순간 위치 추적이 멈춰, 사라지는 도중에 페이지를 스크롤하면 기준 요소에서 떨어져 보였습니다.
  - 스크롤로 위치가 바뀔 때마다 스크롤 리스너와 옵저버를 해제하고 다시 등록하던 문제를 수정합니다.
- Updated dependencies [d825769]
  - @seed-design/dom-utils@2.2.0

## 1.1.1

### Patch Changes

- 0201acc: 화면 끝을 기준으로 위치를 잡는 컴포넌트가 노치·홈 인디케이터·가로 화면의 측면 safe area inset을 피하도록 수정합니다. Backdrop과 시트·패널 배경은 그대로 화면 끝까지 채웁니다.
  
  - Dialog·AlertDialog·BottomSheet·MenuSheet는 좌우 inset을 뺀 영역의 가운데에 놓이고, 너비도 그 영역을 넘지 않습니다. Dialog의 기본 너비(90%)는 그 영역을 기준으로 계산합니다.
  - Dialog·AlertDialog는 위아래 inset도 피합니다. Dialog의 최대 높이는 화면 높이의 80%와 위아래 inset 사이 높이 중 작은 쪽입니다.
  - BottomSheet·MenuSheet의 높이는 화면 높이의 90%를 넘지 않고, 위쪽 inset이 그보다 크면 inset 아래까지로 제한됩니다. 넘친 내용은 시트 안에서 스크롤합니다.
  - SidePanel은 붙는 쪽의 inset만큼 넓어지고, 콘텐츠는 inset 안쪽에 놓입니다. md 미만의 기본 너비(80%)는 좌우 inset을 뺀 너비를 기준으로 계산합니다.
  - Popover·HelpBubble·Menu·Select·NavigationMenu는 네 방향의 inset을 피해 위치를 잡고, `overflowPadding`을 화면 끝이 아니라 safe area 경계에서부터 잽니다.

## 1.1.0

### Minor Changes

- 78f0bc1: `usePositionedFloating`에 두 번째 인자 `getChangeDetails`를 추가합니다. 이 함수로 `onOpenChange`의 두 번째 인자를 만들 수 있습니다. 또한 위치를 잡은 floating 요소에 사용 가능한 높이를 담은 CSS 변수 `--seed-popover-available-height`를 설정합니다.

## 1.0.1

### Patch Changes

- 270c93d: 라이선스를 Apache-2.0으로 명시했습니다. 기존에는 `license` 필드가 비어 있어 저장소 루트의 Apache License 2.0과 일치하지 않았고, 배포물에 `LICENSE`와 `NOTICE`가 포함되지 않아 이용 조건을 확인할 수 없었습니다.

  당근 로고를 비롯한 브랜드 리소스는 별도 가이드라인을 따르며, 당근을 사칭하거나 당근 서비스와 관련이 있는 것처럼 오인하게 하는 사용은 허용되지 않습니다. 자세한 내용은 `NOTICE` 파일을 참고해주세요.

## 1.0.0

### Major Changes

- 029d052: Help Bubble Tooltip 컴포넌트를 추가합니다.
