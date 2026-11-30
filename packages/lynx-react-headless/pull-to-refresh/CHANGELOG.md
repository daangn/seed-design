# @seed-design/lynx-react-pull-to-refresh

## 1.1.4

### Patch Changes

- 50fd57f: Lynx `PullToRefresh`를 iOS에서 한 번 당겼는데 `onPtrPullStart`·`onPtrPullEnd`가 두 번씩 호출되던 문제를 수정합니다. `enableMultiTouch`를 켜면 touchstart 이벤트가 native 제스처 시작보다 늦게 오는데, 이때도 터치 도중 다시 시작한 native 제스처를 같은 터치로 보고 당김을 새로 시작하지 않습니다.

## 1.1.3

### Patch Changes

- 6c405cc: Lynx `PullToRefresh`를 iOS에서 한 번 당겼는데 `onPtrPullStart`·`onPtrPullEnd`가 여러 번 호출되던 문제를 수정합니다. 터치 도중 native 제스처가 끝났다가 다시 시작돼도 같은 터치 안에서는 당김을 새로 시작하지 않고, 첫 판정을 이어갑니다.

## 1.1.2

### Patch Changes

- c49d5bb: Lynx `PullToRefresh` 안의 가로 스크롤 영역에서 손가락이 처음 몇 px 아래로 움직인 뒤 가로로 스와이프하면 당김이 터치를 가져가 가로 스크롤이 막히던 문제를 수정합니다. 이제 손가락이 일정 거리를 움직인 뒤 방향을 판정합니다.

## 1.1.1

### Patch Changes

- 0b383d3: `@lynx-js/gesture-runtime` 의존성을 2.1.3으로 업데이트합니다. 다시 렌더링할 때 같은 gesture callback을 불필요하게 다시 등록하지 않습니다.
- 4b1d559: `@lynx-js/react` peer dependency 하한을 `>=0.100.0`에서 `>=0.117.0`으로 올려 Lynx 패키지 전체와 맞춥니다.

## 1.1.0

### Minor Changes

- d4ec62d: `PullToRefresh`에 `PullToRefreshListContent`(`PullToRefresh.ListContent`)를 추가합니다. 세로 `<list>`를 당겨서 새로고침할 수 있습니다. iOS에서 당김 중 list가 함께 스크롤되지 않도록 `custom-list-name`의 기본값은 `"list-container"`입니다.

## 1.0.0

### Major Changes

- a684488: (BREAKING CHANGE: `@seed-design/lynx-react`, `@seed-design/lynx-css`, 직접 설치한 모든 `@seed-design/lynx-react-*` 패키지를 함께 `^1.0.0`으로 올리고 [SEED Lynx 1 업그레이드 가이드](https://seed-design.io/lynx/updates/upgrade/v1)에 따라 코드를 수정해야 합니다.)
  
  SEED Lynx 패키지를 `1.0.0`으로 출시하고, 이후 버전부터 semver에 따라 호환성을 안내합니다.
  
  - 기존 코드의 수정이 필요한 변경은 major 버전으로, 기존 사용법을 유지하는 기능 추가는 minor 버전으로, 오류 수정은 patch 버전으로 배포합니다.

### Minor Changes

- b7cad68: Lynx `PullToRefresh` 컴포넌트를 추가합니다.
  
  - `PullToRefresh.Root`·`Indicator`·`Content`와 `onPtrRefresh`로 콘텐츠를 당겨 새로고침하고 당긴 정도를 표시할 수 있습니다.
  - 앱의 `pluginReactLynx` 설정에 `enableNewGesture: true`를 추가해야 합니다.
  - `npx @seed-design/cli@latest add ui:pull-to-refresh`로 Registry 컴포넌트를 설치할 수 있습니다.
  - 스타일 없이 조합하려면 `@seed-design/lynx-react-pull-to-refresh`를 사용합니다.
