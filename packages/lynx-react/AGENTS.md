# packages/lynx-react

`@seed-design/react`의 Lynx 대응 스타일드 컴포넌트 패키지(`@seed-design/lynx-react`)다. `@seed-design/lynx-css` Recipe와 `packages/lynx-react-headless/*` 로직을 조합하며 Lynx 런타임 제약을 따른다.

## 검증

루트 `bun test:lynx-react`가 기본이다. 이 패키지만 빠르게 돌릴 때:

- `bun --filter @seed-design/lynx-react test`: Rstest와 ReactLynx Testing Library
- `bun --filter @seed-design/lynx-react typecheck`: 소스와 테스트 tsconfig를 둘 다 검사
- 렌더 스냅숏 갱신 → 패키지 디렉터리에서 `bun run test <경로 일부> -u`. CI와 같은 비교는 `CI=1 bun run test <경로 일부>`(새 스냅숏도 실패로 본다)

## 규칙

### 런타임 불변식

어기면 타입 검사는 통과하고 기기에서만 깨진다.

- intrinsic tag(`<view>`, `<text>`, `<image>`) → 컴포넌트 파일 안에서 리터럴 JSX로 렌더링한다. 변수 tag, `React.createElement("view", ...)`, 공통 유틸의 native tag factory, `withProvider`·`withContext`에 intrinsic string 전달을 쓰지 않는다. `React.createElement` 형태로 컴파일되어 Lynx 컴파일러의 리터럴 JSX 정적 분석을 우회하고 `BackgroundSnapshot not found` 런타임 오류를 낸다(`src/utils/create-slot-recipe-context.tsx`의 `assertNotIntrinsicComponent`가 막는다). slot factory가 필요하면 `components/MenuSheet/MenuSheet.tsx`의 `createViewSlot`처럼 파일 안에서 리터럴 JSX를 반환한다.
- `children` → `{...nativeProps}`에 섞지 않는다. `const { children, ...nativeProps } = restProps`로 분리해 JSX children으로 넘긴다.
- ref → `forwardRef`에서 null ref를 Lynx primitive에 넘기지 않는다. `{...(ref ? { ref } : {})}`로 있을 때만 전달한다.
- CSS `inherit` → Lynx가 지원하지 않는다. 필요한 값은 요소에 직접 적용한다.
- `.at()`·`toSorted()` 같은 ES2022+ 배열 메서드, `Object.hasOwn`, `URL`·`URLSearchParams`, `Intl.DateTimeFormat` 등은 일부 Lynx 런타임과 Android에 없다 → 메시지가 알려 주는 대체 코드를 쓴다. `seed/no-unsupported-lynx-runtime-api`가 막는다. Node에서 도는 테스트 파일은 제외한다. 기기에서 새 미지원 API를 발견하면 이 규칙 목록에 추가한다.
- `"main thread"` 함수에서 directive 없는 일반 함수를 호출하려면 그 import에 `with { runtime: "shared" }`를 붙인다(ReactLynx 「Cross-thread Shared Modules」). 없으면 main thread에 함수가 없어 기기에서만 깨진다. import한 함수 자체가 `"main thread"` 함수이거나, 상수만 읽거나, `runOnBackground` 인자 안에서 호출하면 필요 없다. `seed/require-shared-import-in-main-thread`가 `@seed-design/*` import의 호출만 막는다 → 상대 경로 import와 barrel 재export를 거친 함수는 직접 확인한다.

### 파일과 공개 API

- 컴포넌트는 `src/components/<ComponentName>/`에 `<ComponentName>.tsx`, `index.ts`, 필요하면 `<ComponentName>.namespace.ts`를 둔다. 훅은 `src/hooks/<useName>.ts`, 유틸은 `src/utils/<util-name>.ts`에 둔다.
- 테스트는 대상 옆 `<file>.test.{ts,tsx}`에 둔다(`Menu/__tests__/`만 예외).
- 새 공개 모듈 → 컴포넌트 `index.ts`에서 이름으로 re-export하고 `src/index.ts`까지 연결해야 공개된다.

### 컴포넌트 구성

- 모든 컴포넌트는 `React.forwardRef`와 `displayName`을 쓴다.
- Recipe는 `@seed-design/lynx-css/recipes/<name>`에서 import하고, Recipe className과 사용자 `className`을 `clsx`로 병합한다. React 레이어에 `style`을 직접 쓰지 않는다 → Recipe로 옮긴다.
- variant props(`size`, `tone`, `variant` 등)를 손으로 destructuring하거나 타입 캐스트로 분리하지 않는다 → 단일 Recipe는 `recipe.splitVariantProps(props)`, 여러 Recipe는 `src/utils/split-multiple-variants-props.ts`의 `splitMultipleVariantsProps(props, recipes)`, compound Recipe는 `createSlotRecipeContext`가 주는 분리 도구를 쓴다.
- 컴포넌트 최외곽 native 노드 → `../../utils/seed-tag`의 `seedTagProps(seedTag(<recipe>SeedTagSpec, variantProps))`로 태그를 넣는다. iOS는 `ios-platform-accessibility-id`, 그 밖은 `lynx-test-tag`가 된다. `lynx-test-tag`를 직접 쓰지 않는다 → DevTool이 든 iOS 앱에서 노드를 태그 라벨의 접근성 요소 하나로 만들어 자식을 가리고 `accessibility-label`을 덮는다. 사용자 props보다 앞선 `mergeProps` source에 두어 사용자가 넘긴 값이 이기게 한다. 테스트 환경의 `SystemInfo.platform`은 `iOS`라 테스트는 `ios-platform-accessibility-id`로 확인한다.
- compound Recipe의 className·slot 연결 → `../../utils/create-slot-recipe-context`의 `createSlotRecipeContext`. 이 도구는 className·slot 연결만 맡는다.
- checked, disabled, 계산된 문자열, ref 같은 런타임 상태 → 컴포넌트 파일의 `React.createContext`로 전달한다. context가 없으면 throw해 잘못된 조합을 드러낸다.

### floating 레이어

Menu·Select·HelpBubble처럼 화면 위에 뜨는 레이어의 host 규칙이다.

- raw `<overlay>`를 쓰지 않는다 → `@lynx-js/lynx-ui-overlay`의 `OverlayView`를 감싸지 않고 직접 쓴다. `container`가 없으면 `<view>`, 있으면 native `<overlay>`로 렌더링한다. Dialog Positioner와 Sheet 계열이 쓰는 lynx-ui `SheetView`도 같은 `OverlayView`다.
- 레이어 host 파트는 `Pick<OverlayViewProps, "container" | "overlayLevel" | "overlayViewProps">`를 공개 Props로 둔다. Dialog 계열의 `dialogViewProps`, Sheet 계열의 `nativeProps`는 native pass-through 이름으로 유지한다. Registry의 단일 조립 컴포넌트는 `container`·`overlayLevel`만 받아 전달한다.
- `OverlayView`는 배치 스타일을 정하지 않는다. `className`·`style`은 view 모드에서 레이어 `<view>`, overlay 모드에서 `<overlay>` 안의 `<view>`에 붙는다 → view 모드는 `position: fixed`, overlay 모드는 `relative`로 컴포넌트가 바꾼다(Dialog Positioner·`SheetView`와 같다). view 모드 레이어는 Lynx view 안에만 그려지고, `container="window"` 레이어는 Lynx view 밖 host의 native 내비게이션 바까지 덮는다.
- 비모달 레이어(HelpBubble)는 view 모드에서 전체 화면 크기를 주지 않는다 → 전체 화면 레이어는 아래 요소의 탭을 가로챈다. 바깥 탭 닫기도 탭 영역을 깔지 않고 레이어 요소의 `global-bindtap`으로 판정한다 → 탭한 요소도 같은 탭을 받는다. 이벤트 `detail.x`·`detail.y`는 page 기준이므로 root rect를 더해 `relativeTo: "screen"` rect와 비교한다(overlay 안의 레이어 요소도 page의 탭을 받는다).
- overlay 모드의 레이어 `<view>`는 `event-through`가 기본 `true`라 backdrop이 탭을 받지 못하고 아래 화면으로 넘긴다. 이 값은 자식에게 상속된다.
  - 바깥 탭을 막고 backdrop에서 받는 레이어(Menu·Select) → `overlayViewProps`에 `"event-through": false`를 넣는다.
  - 바깥 탭을 아래 화면에 넘기는 비모달 레이어 → 기본값을 두고, 탭을 받아야 하는 콘텐츠 요소에 `event-through={false}`를 준다. 빠뜨리면 콘텐츠 탭도 아래로 넘어간다.
- 열린 뒤 측정은 열림 effect에서 한다. 두 모드·두 플랫폼 모두 effect 시점의 `boundingClientRect`가 최종 값과 같았다. `bindshowoverlay`에 기대지 않는다 → iOS는 `visible` 상태로 mount한 `<overlay>`에서 이 이벤트를 보내지 않고, `visible`이 false→true로 바뀔 때만 보낸다(Android는 mount 때도 보낸다).
- 레이어 safe area → Positioner가 레이어를 `@seed-design/lynx-react-use-safe-area`의 `OverlaySafeAreaProvider`(floating 레이어 headless는 `@seed-design/lynx-react-floating`의 재export)로 감싸고 `container`를 넘긴다. `container`가 있으면 `SeedProvider`의 `windowSafeAreaInsets`가 하위 트리의 safe area가 된다. Positioner가 직접 inset을 읽으면(Dialog 계열의 padding) 읽는 컴포넌트를 Provider 안쪽 자식으로 분리한다 → 같은 컴포넌트에서 감싸면 바깥 값을 읽는다.
- `boundingClientRect`의 `relativeTo: "screen"` 기준이 플랫폼마다 다르다(iOS는 화면, Android는 Lynx view 기준). 위치는 레이어 rect를 뺀 레이어 기준 좌표로 계산한다(Menu·Select의 `overlayRect` 방식). 레이어 없이 `position: fixed`로 그리는 view 모드는 Lynx view 기준이므로 root rect를 뺀다 → 빼지 않으면 Lynx view가 화면 원점에서 시작하지 않는 iOS·데스크톱 host에서 그만큼 어긋난다.
- `overlayViewProps.visible`은 `OverlayView`의 `overlayLevel` 지연 표시(첫 2 frame 숨김, lynx-ui가 밝힌 Android 예외 회피)를 덮어쓴다 → 닫힌 동안 mount를 유지할 때만 `visible: false`를 넘기고 열 때는 넘기지 않는다. view 모드는 `visible`이 없으므로 레이어에 `display: none`을 준다. 숨길 때 레이어 안 `bindlayoutchange`가 0 크기로 오므로 측정에 쓰지 않는다.
- `binddismissoverlay`는 `<overlay>`가 `visible=false`가 될 때마다 온다. 소비자가 `visible: false`로 숨길 때와, iOS에서 `overlayLevel`을 지정해 mount한 직후(지연 표시 전)에도 온다 → 이 둘을 `"dismiss"` reason으로 처리하지 않는다.
- Android 뒤로 가기는 overlay 모드에서 `bindrequestclose`로 오고 페이지는 남는다. view 모드에는 `binddismissoverlay`·`bindrequestclose`가 없어 레이어를 닫을 수 없고, 뒤로 가기는 host 페이지 자체를 닫는다.

### 애니메이션

- 프레임 기반 → `requestAnimationFrame`을 쓴다. `setInterval`을 쓰지 않는다.
- main thread 애니메이션 → `useMainThreadRef`, `main-thread:ref`, `"main thread"` directive 같은 기존 패턴을 따른다. thread 사이에 공유하는 함수는 각 실행 환경의 directive 규칙을 확인한다.
- 반복 애니메이션 → React state 대신 `setStyleProperty`·`setStyleProperties`로 스타일을 직접 갱신한다.

### 렌더 스냅숏

Lynx 패키지의 렌더·commit 측정 규칙이다. headless(`packages/lynx-react-headless/AGENTS.md`)와 문서 예제(`packages/lynx-examples/AGENTS.md`)의 시나리오 테스트도 이 규칙을 따른다.

- 측정은 `@seed-design/lynx-rstest-config/renders`의 `await expectRenderSnapshot(action, hint)` 하나로 한다. `action`을 실행하고 commit이 더 생기지 않고 예약된 `lynx.requestAnimationFrame`이 없을 때까지 기다린 뒤, 그 구간을 테스트 파일 옆 `__snapshots__/`와 비교한다. `hint`는 스냅숏 이름이 된다 → `"mount"`, `"rerender"`, `"toggle on"`처럼 측정 구간을 쓴다.
- 기기처럼 `render(ui, { enableMainThread: true, enableBackgroundThread: true })`로 렌더하고, mount는 `render()` 호출 자체를 감싸 hydration commit까지 잰다.
- 한 파일에서 dual-thread render 뒤에 single-thread render를 하면 ref 식별자가 섞여 ref 테스트가 깨진다 → 렌더 시나리오 블록은 single-thread 테스트들 뒤, 파일 끝에 둔다.
- 같은 이벤트 key에 Main Thread handler가 있으면 테스트 런타임이 Background handler를 부르지 않는다 → `useScaleFeedback`의 `main-thread:bindlayoutchange`처럼 측정을 덮는 handler는 mock에서 뺀다.

스냅숏 읽기:

- `renders`: background thread 함수 컴포넌트의 렌더 수. 키는 `displayName`(없으면 함수 이름)이다. 스타일드 부품과 headless 부품이 같은 이름(`SwitchControl` 등)이면 합쳐 세므로 2는 두 레이어가 한 번씩 렌더된 것이다. Provider는 `Context`로 센다.
- `commits.total`: `rLynxChange` 수(hydration 포함). 빈 commit도 native 왕복 비용이다.
- `commits.nonEmpty`: snapshot patch나 Main Thread 함수 호출을 실은 commit 수.
- `total`: 같은 테스트의 두 번째 측정부터 붙는 누적값.

비교 범위:

- 스냅숏은 개발 버전(lockfile에 고정된 `@lynx-js/react` 0.125.0)에서 비교한다. 개발 버전을 바꾸면 스냅숏을 다시 잰다.
- 값은 lockfile 설치 그대로 `bun utils:build && bun lynx-headless:build` 뒤에 잰다. headless `lib/`가 오래되면 값이 틀린다.
- 스냅숏 diff는 리뷰 대상이다. 컴포넌트·headless 동작을 바꿨으면 바뀐 스냅숏마다 늘거나 준 이유를 설명할 수 있어야 한다.

이상 신호. 측정값이 아래에 해당하면 스냅숏을 그대로 갱신하지 말고 원인을 찾아 고치거나, 고치지 못하면 원인 위치와 함께 보고한다.

- 같은 props·같은 element rerender에서 `nonEmpty` > 0. 부모 rerender가 보내는 빈 commit 1회(`total: 1, nonEmpty: 0`)는 구조상 남는다.
- 값이 같은 native 이벤트(같은 폭의 `layoutchange`, `load` 재발화)를 다시 보냈는데 렌더나 commit이 생긴다.
- 한 상호작용에서 관련 없는 형제나 항목 전체가 다시 렌더된다. 항목 수를 바꿔 같은 상호작용을 재면 `renders`·`commits.total`이 항목 수에 비례해 는다.
- 한 컴포넌트가 한 상호작용에서 3회 이상 렌더된다(같은 이름의 스타일드·headless 합산은 레이어 수로 나눠 본다).
- mount가 항목 수에 비례한 commit을 만든다.
- disabled 상태의 상호작용이 렌더나 commit을 만든다.
- `Commits did not settle after N schedules.` 오류. commit이나 frame 예약이 끝없이 이어진다.

### 웹과의 차이 문서화

- Lynx가 지원하지 않는 prop → 타입에서 `Omit`하고 `@platform Lynx` JSDoc을 단다.
- Lynx 지원 범위를 바꿈 → `docs/content/lynx/components/<component>.mdx`도 확인한다.
- frontmatter `compatibility.lynx` → 확정된 Lynx Engine 최소 버전과 XElement가 있을 때만 쓴다.
