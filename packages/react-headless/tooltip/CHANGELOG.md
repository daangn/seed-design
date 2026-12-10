# @seed-design/react-tooltip

## 1.0.2

### Patch Changes

- d825769: Popover, Help Bubble, Help Bubble Tooltip, Menu, Navigation Menu, Select가 mount된 뒤 바뀐 `overflowPadding`을 위치에 반영하지 않고, Popover, Help Bubble, Help Bubble Tooltip이 바뀐 `flip` 배열을 반영하지 않던 문제를 수정합니다.
- d825769: 웹뷰 위 네이티브 바나 툴바처럼 `resize` 없이 safe area inset이 바뀌면 Popover, Help Bubble, Menu, Navigation Menu, Select가 이전 inset으로 위치를 잡아 네이티브 바와 겹치고, Snackbar가 피해야 할 영역과 겹치던 문제를 수정합니다.
- Updated dependencies [d825769]
- Updated dependencies [d825769]
- Updated dependencies [53e7665]
- Updated dependencies [d825769]
  - @seed-design/react-floating@1.1.2
  - @seed-design/dom-utils@2.2.0

## 1.0.1

### Patch Changes

- 270c93d: 라이선스를 Apache-2.0으로 명시했습니다. 기존에는 `license` 필드가 비어 있어 저장소 루트의 Apache License 2.0과 일치하지 않았고, 배포물에 `LICENSE`와 `NOTICE`가 포함되지 않아 이용 조건을 확인할 수 없었습니다.

  당근 로고를 비롯한 브랜드 리소스는 별도 가이드라인을 따르며, 당근을 사칭하거나 당근 서비스와 관련이 있는 것처럼 오인하게 하는 사용은 허용되지 않습니다. 자세한 내용은 `NOTICE` 파일을 참고해주세요.

- Updated dependencies [270c93d]
  - @seed-design/dom-utils@2.0.1
  - @seed-design/react-floating@1.0.1
  - @seed-design/react-primitive@2.0.1

## 1.0.0

### Major Changes

- 029d052: Help Bubble Tooltip 컴포넌트를 추가합니다.

### Patch Changes

- Updated dependencies [029d052]
- Updated dependencies [ec33023]
  - @seed-design/react-floating@1.0.0
  - @seed-design/react-primitive@2.0.0
