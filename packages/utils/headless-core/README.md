# @seed-design/headless-core

SEED 헤드리스 컴포넌트의 플랫폼 중립 상태 커널입니다. React(`@seed-design/react-*`)와 Lynx(`@seed-design/lynx-react-*`) 헤드리스 패키지가 같은 컴포넌트 상태와 규칙을 공유하도록 만듭니다.

이 패키지의 export는 SEED 헤드리스 패키지 내부용(`@internal`)입니다. 직접 사용하지 마세요.

## 구조

```
headless-core            컴포넌트의 논리 상태와 순수 계산
  ├─ react-headless/*    createReactParts로 연결 → DOM·ARIA·data-*, floating-ui·Radix 등
  └─ lynx-react-headless/*  createLynxParts로 연결 → accessibility-*, Lynx UI 등
```

- **primitive**: 컴포넌트 하나의 상태(`open`, `value`, `checked` 등), controlled·uncontrolled 처리, 변경 콜백, 상태 전이 api, 슬롯별 논리 상태를 담습니다. `primitive(name).use(...).define(...)`로 상태 조각을 조립해 만듭니다.
- **순수 계산**: 날짜 정책, pagination 항목, slider 값, 제스처 step 함수처럼 플랫폼과 무관한 계산입니다. 두 플랫폼이 함께 쓰는 계산만 두고, 한 플랫폼만 쓰는 계산은 그 플랫폼 패키지에 둡니다.

플랫폼마다 다른 부분(렌더링, 이벤트, 포커스·키보드, 위치 계산, 접근성 표현, 플랫폼 UI 라이브러리)은 각 헤드리스 패키지가 구현합니다. 두 플랫폼에 있는 컴포넌트에서 한 플랫폼에만 필요한 상태는 그 패키지가 primitive를 `.extend()`해 덧붙입니다. 한 플랫폼에만 있는 닫힘 이유나 파일·항목 타입은 `createSelectPrimitive<Reason>()`처럼 factory의 타입 인자로 넘깁니다.

## 원칙

- 상태는 core primitive가 가집니다. 한 플랫폼에만 있는 컴포넌트(SideNavigation, Tooltip, LoopScroll 등)도 같고, 다른 플랫폼이 그대로 쓸 수 있게 플랫폼 중립으로 씁니다. 자체 상태를 가진 플랫폼 컴포넌트는 controlled 모드로만 연결합니다. 다른 스레드에서 돌 수 있는 제스처 session이 전이를 정하는 PullToRefresh는 session이 상태를 갖고, primitive는 렌더링에 쓰는 `phase`만 따라 갖습니다.
- core는 DOM·React·Lynx를 모릅니다. 플랫폼마다 다른 스케줄러는 인자로 주입받습니다.
- core는 core 어휘(`DismissReason` 등)만 쓰고, 공개 API 이름과의 매핑은 플랫폼 패키지가 합니다.

## 개발

```sh
bun test packages/utils/headless-core
bun --filter @seed-design/headless-core typecheck
```
