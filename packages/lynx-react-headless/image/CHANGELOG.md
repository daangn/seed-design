# @seed-design/lynx-react-image

## 1.1.0

### Minor Changes

- a6d9a86: 이미지의 `load`·`error` 이벤트가 화면에서 바뀌는 부분만 다시 렌더링합니다.
  
  - `Image.Root`가 로딩 상태를 바뀔 때마다 하위 트리 전체를 다시 렌더링하지 않습니다. `Image.Fallback`처럼 상태를 읽는 slot만 다시 렌더링합니다.
  - 로딩 완료 여부만 구독하는 `useImageLoaded()`를 추가합니다. `loading`과 `error` 사이의 전환에는 다시 렌더링하지 않습니다.
  - `ImageFrame`, `Avatar`는 `useImageLoaded()`를 사용해 실패한 이미지의 `error` 이벤트로 commit을 만들지 않습니다.

## 1.0.2

### Patch Changes

- 582d25b: Lynx 컴포넌트의 첫 표시와 상호작용에서 화면에 반영할 변경 없이 반복되던 렌더링과 커밋을 줄입니다.
  
  - `Tabs`·`ChipTabs`의 초기 레이아웃, `AppBar`의 너비 측정, `SegmentedControl`의 항목 등록, `Slider`의 값 변경에서 불필요한 하위 갱신을 줄입니다.
  - `Avatar`·`ImageFrame`의 이미지 로드 및 실패 상태가 중복 반영되는 문제를 수정합니다.
  - `ReactionButton`과 `AttachmentDisplay`·`AttachmentInput`의 항목 액션에서 눌림 피드백에 중복되던 상태 갱신을 줄입니다.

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

- fa699aa: Lynx 이미지의 로딩 상태와 대체 콘텐츠를 구성하는 headless `Image` 컴포넌트를 추가합니다.

  - `Image.Root`가 로딩 상태를 공유하고, native `image` 요소를 렌더링하는 `Image.Content`가 로드·오류 이벤트를 상태에 연결합니다.
  - `Image.Fallback`은 이미지가 로딩 중이거나 로드에 실패했을 때 대체 콘텐츠를 표시하고, 로드에 성공하면 숨깁니다.
  - 이미지 주소가 변경되면 상태를 초기화하고 이전 요청에서 발생한 이벤트를 무시합니다.
  - 직접 동작을 구성하는 `useImage`와 하위 컴포넌트에서 상태를 읽는 `useImageContext`를 함께 제공합니다. 시각적 스타일은 사용처에서 지정합니다.
