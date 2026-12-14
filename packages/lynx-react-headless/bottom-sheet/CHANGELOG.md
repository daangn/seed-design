# @seed-design/lynx-react-bottom-sheet

## 1.3.2

### Patch Changes

- e4fcae6: `container`를 지정한 Dialog·Alert Dialog·Bottom Sheet·Menu Sheet를 Android 뒤로 가기로 닫은 뒤 다시 열 수 없던 문제를 고쳤습니다. 뒤로 가기는 native overlay를 직접 닫는데, 컴포넌트는 열린 상태로 남아 있었습니다.
  
  이제 뒤로 가기로 overlay가 닫히면 컴포넌트도 닫히고 `onOpenChange(false)`가 호출됩니다. Backdrop의 `clickToClose`가 `false`여도(Alert Dialog 기본값) 닫힙니다. native가 overlay를 이미 닫았기 때문이며, React 버전에서 Escape 키로 닫히는 것과 같습니다. Bottom Sheet·Menu Sheet의 `onOpenChange` reason은 새 값 `"dismiss"`입니다. reason을 직접 나열한 타입(`"trigger" | "closeButton" | "interactOutside" | "drag"`)을 쓰고 있다면 `BottomSheetOpenChangeReason`이나 `MenuSheetOpenChangeReason`으로 바꾸세요. `forceMount`로 overlay를 남겨 두는 경우에는 다음에 열 때 보이도록 overlay를 새로 만듭니다.

## 1.3.1

### Patch Changes

- 03758c6: `Menu`, `HelpBubble`, `BottomSheet`을 열고 닫거나 항목을 선택할 때 열림 상태를 쓰지 않는 부품이 다시 렌더링되지 않도록 합니다.
  
  - `Menu.Item`은 열림·위치가 바뀌어도 다시 렌더링되지 않습니다. 메뉴를 열고 닫을 때 항목 수만큼 생기던 commit이 사라집니다.
  - `HelpBubble`의 화살표와 닫기 버튼은 열고 닫을 때 다시 렌더링되지 않습니다.
  - `BottomSheet`의 backdrop과 레이어는 `show`가 바뀌어도 mount 상태가 그대로면 다시 렌더링되지 않습니다.
  - uncontrolled `Menu`·`Popover`는 열림과 mount를 한 번의 렌더링에 반영합니다. controlled이면 부모가 `open`을 바꾼 렌더링에서 바로 mount합니다.

## 1.3.0

### Minor Changes

- 4dc0edb: Bottom Sheet에 snap·드래그·스크롤 제어 옵션을 추가합니다.
  
  - `onActiveSnapChange`는 시트가 snap point로 움직이기 시작할 때 목표 index와 높이를 알립니다. 애니메이션이 끝나면 `onSnapChange`가 이어서 호출됩니다.
  - `fadeFromIndex`를 지정하면 그 snap point 높이 이상에서 Backdrop이 완전히 어둡고, 바로 아래 snap point 이하에서는 투명하며, 그 사이에서는 시트 위치에 비례해 바뀝니다.
  - `flingEnabled`로 놓은 속도를 snap 판정에 쓸지 정하고, `resolveRelease`(main thread 함수)로 드래그를 놓았을 때 갈 snap point나 닫힘을 직접 정할 수 있습니다.
  - `snapPoints`에 범위가 있는 fit(`{ fit: true, min, max }`)을 쓸 수 있습니다. 내용 높이를 `min`과 `max` 사이로 맞추며, 넘치는 내용은 Body에서 스크롤됩니다. 타입은 `BottomSheetSnapPoint`입니다.
  - `useBottomSheetScrollHandoff`와 `useBottomSheetNoDrag`를 추가합니다. 시트 안의 `scroll-view`·`list`가 스크롤과 시트 드래그를 나눠 받고, 지정한 영역에서 시작한 제스처는 시트가 받지 않습니다. `BottomSheetBody`와 Menu Sheet의 목록도 이 훅으로 같은 판정을 합니다.
- 53edbac: Bottom Sheet에 `onPositionChange`를 추가합니다. main thread 함수로, 드래그와 애니메이션 중 매 프레임 시트가 열린 높이를 받습니다. 시트 높이에 맞춰 안쪽 요소의 크기를 바꿀 때 사용합니다.

## 1.2.1

### Patch Changes

- 79b6276: Android에서 Bottom Sheet를 끄는 동안 시트 아래의 `scroll-view`·`list`가 함께 스크롤되던 문제를 고칩니다. 시트가 플랫폼 터치를 소비하도록 `native-interaction-enabled`를 켭니다(iOS는 기본값이 켜져 있습니다).

## 1.2.0

### Minor Changes

- 1380147: Bottom Sheet에 열림·닫힘 애니메이션이 끝났을 때 호출되는 `onAnimationEnd`를 추가합니다.
  
  - 닫힘(`false`)은 시트 레이어가 화면에서 제거된 뒤에 호출되므로, 시트를 닫은 뒤 띄우는 스낵바 같은 native UI가 닫히는 overlay와 함께 사라지지 않습니다.

## 1.1.1

### Patch Changes

- c1c11e0: `skipAnimation`으로 연 Bottom Sheet·Menu Sheet가 레이어 크기를 측정한 뒤 닫힌 위치로 돌아가 화면에 보이지 않던 문제를 수정합니다. 측정값으로 시트의 인라인 style이 다시 적용되어도 현재 위치를 유지합니다.

## 1.1.0

### Minor Changes

- 6897d40: Bottom Sheet·Menu Sheet·Dialog가 LynxView의 `vh`·`vw` 대신 Positioner 레이어를 측정한 크기로 크기와 snap 위치를 계산합니다. 내용 높이로 삽입된 LynxView에서 `container="window"` 시트가 보이지 않던 문제와, `container` 레이어가 LynxView보다 클 때 시트·Dialog의 최대 높이가 LynxView 높이를 기준으로 계산되던 문제를 수정합니다.
  
  - 백분율 snap point는 `screenHeight`·`screenWidth`를 넘기지 않으면 레이어를 측정한 뒤 열리기 시작합니다. 넘긴 값은 계속 우선합니다.
  - `useBottomSheetContext()`가 측정한 레이어 크기 `layerSize`를 제공합니다.
  - `fit` 시트가 하단 padding만 잡힌 첫 layout 높이에서 멈추던 문제를 수정합니다. 진입 중이거나 열린 `fit` 시트는 내용 높이가 바뀌면 새 높이로 다시 snap합니다. 드래그 중에는 다시 snap하지 않습니다.

## 1.0.2

### Patch Changes

- b7eb437: (사용자 변경사항 없음) 내부 의존성 `@lynx-js/motion`을 0.0.8로 갱신합니다. 이 버전은 Motion 구현을 패키지 안에 포함하므로 `framer-motion`·`motion-dom`·`motion-utils`가 더 이상 함께 설치되지 않습니다.
- 4b1d559: `@lynx-js/react` peer dependency 하한을 `>=0.100.0`에서 `>=0.117.0`으로 올려 Lynx 패키지 전체와 맞춥니다.

## 1.0.1

### Patch Changes

- 7540d3c: BottomSheet의 높이가 바뀔 때 배경이 깜빡이던 문제를 수정합니다. 리사이즈 중 닫거나 드래그해도 현재 배경 농도에서 자연스럽게 이어집니다.

## 1.0.0

### Major Changes

- a684488: (BREAKING CHANGE: `@seed-design/lynx-react`, `@seed-design/lynx-css`, 직접 설치한 모든 `@seed-design/lynx-react-*` 패키지를 함께 `^1.0.0`으로 올리고 [SEED Lynx 1 업그레이드 가이드](https://seed-design.io/lynx/updates/upgrade/v1)에 따라 코드를 수정해야 합니다.)
  
  SEED Lynx 패키지를 `1.0.0`으로 출시하고, 이후 버전부터 semver에 따라 호환성을 안내합니다.
  
  - 기존 코드의 수정이 필요한 변경은 major 버전으로, 기존 사용법을 유지하는 기능 추가는 minor 버전으로, 오류 수정은 patch 버전으로 배포합니다.

### Minor Changes

- 0e01546: SEED 스타일 없이 `BottomSheet`를 조합하는 `@seed-design/lynx-react-bottom-sheet`를 제공합니다.
  
  - `Root`의 `open`·`defaultOpen`·`onOpenChange`로 열림 상태와 변경 사유를 관리합니다.
  - `Trigger`·`Backdrop`·`Positioner`·`Content`·`Handle`·`CloseButton`을 조합하며, `Positioner`는 `container`를 지정한 overlay 레이어를 채웁니다.
