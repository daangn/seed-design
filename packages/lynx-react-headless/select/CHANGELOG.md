# @seed-design/lynx-react-select

## 1.2.1

### Patch Changes

- 839058a: `container`를 지정한 Select를 Android 뒤로 가기로 닫은 뒤 다시 열면 Trigger만 열린 상태가 되고 목록이 보이지 않던 문제를 고쳤습니다. 뒤로 가기는 native overlay를 직접 닫고, 같은 overlay는 다시 보이게 해도 나타나지 않습니다. 그래서 뒤로 가기로 닫히면 exit transition 없이 바로 닫고, 다음에 열 때는 overlay를 새로 만듭니다.

## 1.2.0

### Minor Changes

- 2c85259: 선택 값이 바뀌면 선택 상태가 바뀐 Item만 다시 렌더링합니다. Item은 선택 값을 context 대신 `useSelect`가 반환하는 `valueStore`로 구독하므로, 항목 수가 늘어도 선택 한 번의 렌더링과 commit 수가 늘지 않습니다. `useSelectContext`와 `useSelectItemsContext`는 계속 `value`를 반환합니다.

### Patch Changes

- Updated dependencies [7264615]
  - @seed-design/lynx-react-use-controllable-state@1.1.0

## 1.1.2

### Patch Changes

- ef2bc00: Android에서 Menu·Select를 연 채 화면을 끌면 뒤의 `scroll-view`·`list`가 함께 스크롤되던 문제를 고칩니다. 레이어가 플랫폼 터치를 소비하도록 `native-interaction-enabled`를 켭니다(iOS는 기본값이 켜져 있습니다). 메뉴·목록 안의 스크롤은 그대로 동작합니다.

## 1.1.1

### Patch Changes

- c144024: 가로 모드처럼 좌우 safe area inset이 있는 기기에서 Bottom Sheet 안에 연 Menu·Select·Popover·Help Bubble이 inset만큼 안쪽으로 밀리던 문제를 고칩니다. 이미 safe area 안쪽에 그려진 레이어 안에서는 inset을 다시 빼지 않고 위치 경계를 계산합니다.
- Updated dependencies [c144024]
  - @seed-design/lynx-react-floating@1.1.1

## 1.1.0

### Minor Changes

- 1a3af35: `SeedProvider`의 `safeAreaInsets`나 `SafeAreaProvider`가 있으면 Select·Menu·Popover가 숫자 inset으로 위치 경계를 계산합니다. 측정용 probe view를 그리지 않습니다.
  
  - `@seed-design/lynx-react-floating`에 `measureRootRect`와 `getSafeAreaBoundary`를 추가합니다.
  - `SafeAreaProbe`, `measureFloatingBoundary`와 관련 타입, `useSelect`·`useMenu`·`usePopover`가 반환하는 `safeAreaRef`는 deprecated입니다. 다음 메이저 버전에서 제거합니다.
  - Provider가 없는 앱은 지금처럼 동작합니다.
- e77272e: `SeedProvider`에 화면 전체(window) 기준 Safe Area를 넘기는 `windowSafeAreaInsets`를 추가합니다.
  
  - `container`를 지정해 native overlay에 그리는 Bottom Sheet·Menu Sheet·Dialog·Alert Dialog·Menu·Select·Help Bubble은 `windowSafeAreaInsets`로 여백과 위치 경계를 정합니다. LynxView가 탭이나 채팅 화면 상단에 임베드되어 `safeAreaInsets`가 `0`이어도 시트가 home indicator 영역과 겹치지 않습니다.
  - `windowSafeAreaInsets`를 넘기지 않거나 `container`가 없는 레이어는 지금처럼 `safeAreaInsets`를 씁니다.
  - `useSeedContext()`가 `windowSafeAreaInsets`를 반환합니다.

### Patch Changes

- Updated dependencies [1a3af35]
- Updated dependencies [e77272e]
  - @seed-design/lynx-react-floating@1.1.0
  - @seed-design/lynx-react-use-safe-area@1.2.0

## 1.0.2

### Patch Changes

- 6c1fa1f: Lynx 컴포넌트에서 같은 props와 측정값으로 반복하던 main-thread 전송과 하위 파트 렌더링을 줄입니다.
- Updated dependencies [6c1fa1f]
  - @seed-design/lynx-react-use-press-tap@1.0.2

## 1.0.1

### Patch Changes

- 6ec5b80: `globalPropsMode: "event"`에서 host가 `safeAreaInset*` global props를 바꿔도 `useSafeArea`가 이전 값을 반환하던 문제를 수정합니다. 이제 `useGlobalProps()`로 값을 구독해 화면 회전이나 폴더블 기기의 inset 변경을 반영합니다.
  
  - `useGlobalProps()`를 사용하므로 `useSafeArea`를 직접·간접으로 쓰는 headless 패키지의 `@lynx-js/react` peer dependency 하한을 `>=0.117.0`으로 올립니다. `@seed-design/lynx-react`는 이미 `>=0.117.0`을 요구합니다.
- Updated dependencies [6ec5b80]
  - @seed-design/lynx-react-floating@1.0.1

## 1.0.0

### Major Changes

- a684488: (BREAKING CHANGE: `@seed-design/lynx-react`, `@seed-design/lynx-css`, 직접 설치한 모든 `@seed-design/lynx-react-*` 패키지를 함께 `^1.0.0`으로 올리고 [SEED Lynx 1 업그레이드 가이드](https://seed-design.io/lynx/updates/upgrade/v1)에 따라 코드를 수정해야 합니다.)
  
  SEED Lynx 패키지를 `1.0.0`으로 출시하고, 이후 버전부터 semver에 따라 호환성을 안내합니다.
  
  - 기존 코드의 수정이 필요한 변경은 major 버전으로, 기존 사용법을 유지하는 기능 추가는 minor 버전으로, 오류 수정은 patch 버전으로 배포합니다.

### Minor Changes

- e5ebfb1: SEED 스타일 없이 선택 목록을 조합하는 `@seed-design/lynx-react-select`를 추가합니다.
  
  - `Root`·`Trigger`·`Value`·`Placeholder`·`Positioner`·`Content`·`ScrollArea`·`Group`·`GroupLabel`·`Item`과 `useSelect`으로 단일·다중 선택, 값과 열림 상태 제어, 선택 항목 스크롤을 지원합니다.
  - `formatValue`로 선택값 표시를 지정하고, `disabled`·`readOnly`로 사용자 선택을 제한할 수 있습니다.

### Patch Changes

- Updated dependencies [6faa8c1]
- Updated dependencies [d8228c3]
- Updated dependencies [bc976a5]
- Updated dependencies [a684488]
  - @seed-design/lynx-react-floating@1.0.0
  - @seed-design/lynx-react-use-press-tap@1.0.0
  - @seed-design/lynx-react-use-controllable-state@1.0.0
