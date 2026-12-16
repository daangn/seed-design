# packages/utils/headless-core

React·Lynx 헤드리스 패키지 컴포넌트의 논리 상태(primitive)와 플랫폼 중립 순수 계산을 제공한다. 렌더링·이벤트·접근성 표현·플랫폼 UI 라이브러리 연결은 `packages/react-headless/*`와 `packages/lynx-react-headless/*`가 맡는다.

## 검증

- `bun test packages/utils/headless-core && bun --filter @seed-design/headless-core typecheck`
- 공개 export·타입을 바꿨으면 소비 패키지가 `lib/`를 import하므로 `bun utils:build` 뒤 `bun headless:test`와 `bun test:lynx-react`(Lynx는 `bun lynx-headless:build` 먼저)를 돌린다.
- `bun vp lint --quiet`로 루트 `vite.config.ts`의 headless-core lint override를 확인한다.

## 규칙

### core에 두는 것

- 컴포넌트가 가질 수 있는 논리 상태와 그 전이 → `primitive(name).use(...).define(...)`로 primitive를 만든다. 한 플랫폼에만 있는 컴포넌트도 같다(`sideNavigationPrimitive`, `tooltipPrimitive`, `loopScrollPrimitive`). 다른 플랫폼이 그대로 쓸 수 있게 플랫폼 중립으로 쓴다. 상태 조각(`createToggle`·`createValue`·`createSelection`·`createChoice`·`createPresence`)은 `src/behaviors/`에 둔다. 이 조각은 상태 cell이며 키보드·포인터·포커스 같은 인터랙션 behavior가 아니다. 조각을 미리 설정한 helper는 그것을 쓰는 primitive 옆에 둔다. 예: `field.ts`의 `createFocused`(Field·TextField·SegmentedTextInput의 `focused`).
- 플랫폼 중립 순수 계산(날짜 정책, pagination 항목, slider 값, 제스처 step 함수 등) → 두 플랫폼이 함께 쓰거나 함께 쓸 계산만 둔다. 한 플랫폼만 쓰는 계산은 그 플랫폼 헤드리스 패키지에 둔다.
- 슬롯은 논리 상태(`{ open, disabled }`, `{ selected }`)만 반환한다. ARIA·`data-*`·`accessibility-*`·이벤트 핸들러는 플랫폼 어댑터(`@seed-design/react-create-parts`, `@seed-design/lynx-react-create-parts`)의 바인딩과 각 컴포넌트가 만든다.

### core에 두지 않는 것

- DOM·React·Lynx API와 타입, 플랫폼 UI 라이브러리(floating-ui, Radix, UI SDK, Lynx UI) → 헤드리스 패키지에서 쓴다. 타이머처럼 플랫폼마다 다른 스케줄러는 `Schedule` 같은 인자로 주입받는다.
- 플랫폼 공개 API의 이름(공개 reason 문자열, 공개 details 필드) → core는 `DismissReason` 같은 core 어휘만 알고, 공개 이름과의 매핑은 플랫폼 헤드리스 패키지가 한다.
- 두 플랫폼에 있는 컴포넌트에서 한 플랫폼에만 필요한 상태 → core primitive를 `.extend()`해 플랫폼 패키지에서 덧붙인다. 예: `lynx-react-headless/menu/src/menuParts.ts`의 `lynxMenuPrimitive`.
- 논리 상태가 없는 컴포넌트(측정값, 호출자가 소유한 데이터, 순수 파생만 있음)의 빈 primitive → 만들지 않는다. 예: Sortable의 순서는 호출자가 `onReorder`로 소유하고, 드래그 중인 항목은 main thread 정렬 session의 상태다.
- 한 플랫폼·컴포넌트에만 있는 닫힘 reason, 플랫폼 파일·항목 타입 → `DismissReason`이나 core 타입에 합치지 않고 factory의 타입 인자로 받는다. 예: React Select의 `createSelectPrimitive<"keyboard-close">()`, React Drawer의 `createSheetPrimitive<DrawerDismissReason>(policy)`, `createFileUploadPrimitive<File>()`.

### 상태 소유

- 상태는 언제나 core primitive가 가진다. 자체 상태를 가진 플랫폼 컴포넌트(Radix, UI SDK, Lynx UI 등)는 controlled 모드로만 연결하고, 그 컴포넌트의 변경 요청은 primitive api로 보낸다.
- primitive로 옮긴 컴포넌트에서 `useControllableState`를 함께 쓰지 않는다 → 같은 상태를 두 곳이 갖게 된다.
- 예외: 다른 스레드에서 돌 수 있는 제스처 session이 전이를 정하면(`pull.ts`의 `PullSession`) session이 상태를 갖고, primitive는 렌더링에 쓰는 필드만 driver api 하나(`pullToRefreshPrimitive`의 `syncPhase`)로 따라 갖는다. 이 cell은 option으로 제어·관찰하지 않고, hook은 세 번째 사본을 두지 않는다.

### 작성

- 모듈 최상위 primitive는 `/*#__PURE__*/ (() => primitive(...).use(...).define(...))()` 형태로 감싼다. 타입 인자나 정책을 받는 primitive는 `createXPrimitive` factory 함수로 만들고, 기본 인스턴스는 `/*#__PURE__*/ createXPrimitive()` 단일 호출로 둔다. 호출 뒤에 `.extend()` 같은 체인을 이으면 annotation이 안쪽 호출에만 붙으므로 IIFE로 감싼다. 모듈 최상위 `new` 식(`new WeakMap()` 등)에도 `/*#__PURE__*/`를 붙인다. 빠뜨리면 패키지 루트를 import하는 모든 소비자 번들에 남는다(`src/treeShaking.test.ts`).
- Lynx main thread 함수가 부르는 계산은 클로저 없이 입력·출력만 쓰는 step 함수로 만든다. import 방식과 증상은 `.agents/learnings/entries/lynx-main-thread-headless-core-import.md`를 따른다.
- 비동기 flush는 `queueMicrotask` 대신 `Promise.resolve().then`을 쓴다 → Lynx 이중 스레드 런타임에서 동작한다.
