# @seed-design/react-tabs

## 3.0.3

### Patch Changes

- c9df82e: `swipeable`이 `false`인 캐러셀이 탭 추가나 콘텐츠 높이 변화로 다시 초기화된 뒤에도 스와이프로 탭이 넘어가지 않습니다. `swipeable`이 `true`일 때 `onSwipeStart`와 `onSwipeEnd`가 한 번의 스와이프에 두 번씩 호출되던 문제도 함께 고칩니다.

## 3.0.2

### Patch Changes

- 76baa4b: (사용자 변경사항 없음) 내부 의존성을 호환되는 버전으로 갱신합니다.
- cf30ec4: `Tabs`를 `display: none`으로 숨겼다가 다시 표시하면 indicator가 폭 0인 채로 왼쪽 끝에서 선택된 탭 위치까지 애니메이션되던 문제를 수정합니다.

## 3.0.1

### Patch Changes

- 94b4634: `TabsList`를 portal로 `TabsRoot` 밖에 렌더링해도 인디케이터가 선택한 탭을 따라가도록 수정합니다. 인디케이터 위치를 담는 `--indicator-left`와 `--indicator-width`를 `TabsRoot` 대신 `TabsIndicator` 요소에 지정합니다.

## 3.0.0

### Major Changes

- d4ec62d: 선택한 탭을 화면 안으로 스크롤할 때 탭 옆에 두는 여유 공간을 고정값 16px 대신 탭의 CSS `scroll-margin`으로 정합니다. 탭에 `scroll-margin`을 지정하지 않으면 여유 공간 없이 목록 끝에 맞춰 멈춥니다.
  
  Tabs 인디케이터 위치를 담는 `--indicator-left`가 목록의 padding을 뺀 값, 즉 목록 content box 기준 위치로 바뀝니다. `@seed-design/css`의 Tabs 스타일은 여기에 목록 padding을 더해 인디케이터를 놓으므로, safe area inset처럼 목록 padding만 바뀌어도 인디케이터가 선택한 탭을 따라갑니다.

## 2.0.1

### Patch Changes

- 270c93d: 라이선스를 Apache-2.0으로 명시했습니다. 기존에는 `license` 필드가 비어 있어 저장소 루트의 Apache License 2.0과 일치하지 않았고, 배포물에 `LICENSE`와 `NOTICE`가 포함되지 않아 이용 조건을 확인할 수 없었습니다.

  당근 로고를 비롯한 브랜드 리소스는 별도 가이드라인을 따르며, 당근을 사칭하거나 당근 서비스와 관련이 있는 것처럼 오인하게 하는 사용은 허용되지 않습니다. 자세한 내용은 `NOTICE` 파일을 참고해주세요.

- Updated dependencies [270c93d]
  - @seed-design/dom-utils@2.0.1
  - @seed-design/react-primitive@2.0.1
  - @seed-design/react-supports@1.0.1

## 2.0.0

### Patch Changes

- Updated dependencies [ec33023]
  - @seed-design/react-primitive@2.0.0

## 1.0.5

### Patch Changes

- 81ec9f5: lazyMount를 사용하는 Tabs · ChipTabs에서 멀리 떨어진 탭을 선택하면 다른 탭이 열리던 문제를 해결합니다. lazyMount 및 TabsCarousel 사용 시 TabsContent 자체를 항상 렌더하고, TabsContent의 children만 lazy mount하도록 변경합니다.
- 136a150: iOS 환경에서 ChipTabs + ScrollFog 사용 시 가로 스크롤이 동작하지 않는 문제를 해결합니다.

## 1.0.4

### Patch Changes

- db6ea04: `TabsCarousel`의 `autoHeight`와 `lazyMount`를 함께 사용할 때 lazy content 마운트 후 높이가 갱신되지 않는 문제를 수정합니다.

  - Embla v8 AutoHeight 플러그인이 slide 내부 content의 높이 변화를 감지하지 못하는 알려진 이슈에 대해 `watchResize` workaround를 적용합니다.

## 1.0.3

### Patch Changes

- 2552b1d: Tabs trigger에 포커스 후 키보드 조작으로 탭 변경 시 탭은 변경되지만 포커스가 이동하지 않는 문제를 수정합니다.
- a465d74: Tabs trigger에 포커스된 상태에서 키보드 조작 시 스크롤 등 브라우저 기본 동작이 발생하지 않도록 수정합니다.

## 1.0.2

### Patch Changes

- 938bf0b: TabsCarousel에 onSwipeStart, onSwipeEnd 이벤트 콜백을 추가합니다.

## 1.0.1

### Patch Changes

- ae1b768: :focus-visible selector를 사용하기 전 브라우저에서 selector를 지원하는지 확인합니다.
- Updated dependencies [ae1b768]
  - @seed-design/react-supports@0.0.1

## 1.0.0

### Major Changes

- 34f92f2: 🌱 SEED Design 패키지의 첫 메이저 버전을 출시합니다.

### Patch Changes

- Updated dependencies [34f92f2]
  - @seed-design/react-primitive@1.0.0
  - @seed-design/dom-utils@1.0.0

## 0.0.9

### Patch Changes

- ce047f5: Tabs.Carousel의 reInit 이벤트 시 탭 인덱스가 변경되지 않는 문제를 수정합니다.

## 0.0.8

### Patch Changes

- fd7c569: - Tabs.Carousel을 사용하는 경우 Hydration 이후 스크롤 애니매이션이 발생하는 문제를 수정합니다.
  - Tabs.Carousel의 드래그 제스처를 방지하는 영역을 선언할 수 있는 `Tabs.carouselPreventDrag` api를 추가합니다.
  - layout=hug일 때 Indicator에서 발생하는 Layout Shift를 수정합니다.
  - lazyMount 옵션이 의도와 다르게 모든 탭이 한꺼번에 마운트되는 문제를 수정합니다.

## 0.0.7

### Patch Changes

- 739b6bf: Tabs.Indicator의 width가 첫 렌더링 시 0으로 설정되는 문제를 수정합니다.

  Tabs의 불필요한 리렌더링을 줄입니다.

## 0.0.6

### Patch Changes

- Updated dependencies [29ec9f0]
  - @seed-design/react-primitive@0.0.3

## 0.0.5

### Patch Changes

- 7851a31: RSC 지원을 위한 "use client" directive를 추가합니다.

## 0.0.4

### Patch Changes

- e368c69: 패키지 의존성을 최신화합니다.
- Updated dependencies [e368c69]
  - @seed-design/react-primitive@0.0.2
  - @seed-design/dom-utils@0.0.2

## 0.0.3

### Patch Changes

- fee050d: overflow된 Tab 선택 시 스크롤 동작을 추가합니다.

## 0.0.2

### Patch Changes

- 09fecb9: 누락된 seed-design/react-primitive 의존성 추가 및 불필요한 의존성 제거

## 0.0.1

### Patch Changes

- b64023c: Initial release of the next version of Seed Design.
- Updated dependencies [b64023c]
  - @seed-design/dom-utils@0.0.1

## 0.0.1-rc.0

### Patch Changes

- Seed Design V3 release candidate
- Updated dependencies
  - @seed-design/dom-utils@0.0.1-rc.0

## 0.0.0-alpha-20241209060641

### Patch Changes

- tabs 스와이프 관련 이벤트 추가

## 0.0.0-alpha-20241204061301

### Patch Changes

- useSwipeable dragProps

## 0.0.0-alpha-20241203133940

### Patch Changes

- tabs 자잘한 스타일 수정 및 fixTriggerList prop 추가

## 0.0.0-alpha-20241202094027

### Patch Changes

- Tabs에 content-list에 스타일을 변경해요

## 0.0.0-alpha-20241202031729

### Patch Changes

- add --seed-design-tabs-current-tab-enabled-index css variable in root

## 0.0.0-alpha-20241202030714

### Patch Changes

- SSR 문제를 해결해요

## 0.0.0-alpha-20241030023710

### Patch Changes

- alpha
- Updated dependencies
  - @seed-design/dom-utils@0.0.0-alpha-20241030023710

## 0.0.0-alpha-20241014145845

### Patch Changes

- sync style chipTabs, Tabs to figma

## 0.0.0-alpha-20241004093556

### Patch Changes

- prerelease
- Updated dependencies
  - @seed-design/dom-utils@0.0.0-alpha-20241004093556
