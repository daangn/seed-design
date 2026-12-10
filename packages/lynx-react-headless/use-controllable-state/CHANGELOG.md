# @seed-design/lynx-react-use-controllable-state

## 1.1.0

### Minor Changes

- 7264615: `useValueStore`와 `ValueStore` 타입을 추가합니다. 렌더링한 값을 구독하는 store를 반환하므로, 항목이 `useSyncExternalStore`로 필요한 값만 구독해 값이 바뀐 항목만 렌더링되게 할 수 있습니다.

## 1.0.1

### Patch Changes

- 4b1d559: `@lynx-js/react` peer dependency 하한을 `>=0.100.0`에서 `>=0.117.0`으로 올려 Lynx 패키지 전체와 맞춥니다.

## 1.0.0

### Major Changes

- a684488: (BREAKING CHANGE: `@seed-design/lynx-react`, `@seed-design/lynx-css`, 직접 설치한 모든 `@seed-design/lynx-react-*` 패키지를 함께 `^1.0.0`으로 올리고 [SEED Lynx 1 업그레이드 가이드](https://seed-design.io/lynx/updates/upgrade/v1)에 따라 코드를 수정해야 합니다.)
  
  SEED Lynx 패키지를 `1.0.0`으로 출시하고, 이후 버전부터 semver에 따라 호환성을 안내합니다.
  
  - 기존 코드의 수정이 필요한 변경은 major 버전으로, 기존 사용법을 유지하는 기능 추가는 minor 버전으로, 오류 수정은 patch 버전으로 배포합니다.

## 0.1.0

### Minor Changes

- fa699aa: Lynx 상태·press/tap 훅을 독립 패키지로 분리합니다.

  - 기존 `@seed-design/lynx-react`의 훅 import와 Scale Feedback 연동을 유지합니다.
  - 누르는 도중 `disabled`로 바뀌면 pressed 상태를 해제합니다.
