# packages/lynx-react

`@seed-design/react`의 Lynx 대응 스타일드 컴포넌트 패키지(`@seed-design/lynx-react`)다. `@seed-design/lynx-css` Recipe와 `packages/lynx-react-headless/*` 로직을 조합하며 Lynx 런타임 제약을 따른다.

## 검증

루트 `bun test:lynx-react`가 기본이다. 이 패키지만 빠르게 돌릴 때:

- `bun --filter @seed-design/lynx-react test`: Vitest와 ReactLynx Testing Library
- `bun --filter @seed-design/lynx-react typecheck`: 소스와 테스트 tsconfig를 둘 다 검사
- `bun lynx:commits [--base <ref>]`: 컴포넌트·headless 동작을 바꿨으면 commit 수를 기준 브랜치와 비교한다. 읽는 법은 「commit 테스트」

## 규칙

### 런타임 불변식

어기면 타입 검사는 통과하고 기기에서만 깨진다.

- intrinsic tag(`<view>`, `<text>`, `<image>`) → 컴포넌트 파일 안에서 리터럴 JSX로 렌더링한다. 변수 tag, `React.createElement("view", ...)`, 공통 유틸의 native tag factory, `withProvider`·`withContext`에 intrinsic string 전달을 쓰지 않는다. `React.createElement` 형태로 컴파일되어 Lynx 컴파일러의 리터럴 JSX 정적 분석을 우회하고 `BackgroundSnapshot not found` 런타임 오류를 낸다(`src/utils/create-slot-recipe-context.tsx`의 `assertNotIntrinsicComponent`가 막는다). slot factory가 필요하면 `components/MenuSheet/MenuSheet.tsx`의 `createViewSlot`처럼 파일 안에서 리터럴 JSX를 반환한다.
- `children` → `{...nativeProps}`에 섞지 않는다. `const { children, ...nativeProps } = restProps`로 분리해 JSX children으로 넘긴다.
- ref → `forwardRef`에서 null ref를 Lynx primitive에 넘기지 않는다. `{...(ref ? { ref } : {})}`로 있을 때만 전달한다.
- CSS `inherit` → Lynx가 지원하지 않는다. 필요한 값은 요소에 직접 적용한다.
- `.at()`·`toSorted()` 같은 ES2022+ 배열 메서드, `Object.hasOwn`, `URL`·`URLSearchParams`, `Intl.DateTimeFormat` 등은 일부 Lynx 런타임과 Android에 없다 → 메시지가 알려 주는 대체 코드를 쓴다. `seed/no-unsupported-lynx-runtime-api`가 막는다. Node에서 도는 테스트 파일은 제외한다. 기기에서 새 미지원 API를 발견하면 이 규칙 목록에 추가한다.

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

- raw `<overlay>`를 쓰지 않는다 → `@lynx-js/lynx-ui-overlay`의 `OverlayView`를 감싸지 않고 직접 쓴다. `container`가 없으면 `<view>`, 있으면 native `<overlay>`로 렌더링한다. Dialog·Sheet 계열이 쓰는 lynx-ui `DialogView`·`SheetView`도 같은 `OverlayView`다.
- 레이어 host 파트는 `Pick<OverlayViewProps, "container" | "overlayLevel" | "overlayViewProps">`를 공개 Props로 둔다. Dialog 계열의 `dialogViewProps`, Sheet 계열의 `nativeProps`는 native pass-through 이름으로 유지한다. Registry의 단일 조립 컴포넌트는 `container`·`overlayLevel`만 받아 전달한다.
- `OverlayView`는 배치 스타일을 정하지 않는다. `className`·`style`은 view 모드에서 레이어 `<view>`, overlay 모드에서 `<overlay>` 안의 `<view>`에 붙는다 → view 모드는 `position: fixed`, overlay 모드는 `relative`로 컴포넌트가 바꾼다(`DialogView`·`SheetView`와 같다). view 모드 레이어는 Lynx view 안에만 그려지고, `container="window"` 레이어는 Lynx view 밖 host의 native 내비게이션 바까지 덮는다.
- 비모달 레이어(HelpBubble)는 view 모드에서 전체 화면 크기를 주지 않는다 → 전체 화면 레이어는 아래 요소의 탭을 가로챈다. 바깥 탭 닫기도 탭 영역을 깔지 않고 레이어 요소의 `global-bindtap`으로 판정한다 → 탭한 요소도 같은 탭을 받는다. 이벤트 `detail.x`·`detail.y`는 page 기준이므로 root rect를 더해 `relativeTo: "screen"` rect와 비교한다(overlay 안의 레이어 요소도 page의 탭을 받는다).
- overlay 모드의 레이어 `<view>`는 `event-through`가 기본 `true`라 backdrop이 탭을 받지 못하고 아래 화면으로 넘긴다. 이 값은 자식에게 상속된다.
  - 바깥 탭을 막고 backdrop에서 받는 레이어(Menu·Select) → `overlayViewProps`에 `"event-through": false`를 넣는다.
  - 바깥 탭을 아래 화면에 넘기는 비모달 레이어 → 기본값을 두고, 탭을 받아야 하는 콘텐츠 요소에 `event-through={false}`를 준다. 빠뜨리면 콘텐츠 탭도 아래로 넘어간다.
- 열린 뒤 측정은 열림 effect에서 한다. 두 모드·두 플랫폼 모두 effect 시점의 `boundingClientRect`가 최종 값과 같았다. `bindshowoverlay`에 기대지 않는다 → iOS는 `visible` 상태로 mount한 `<overlay>`에서 이 이벤트를 보내지 않고, `visible`이 false→true로 바뀔 때만 보낸다(Android는 mount 때도 보낸다).
- 레이어 safe area → Positioner가 레이어를 `@seed-design/lynx-react-use-safe-area`의 `OverlaySafeAreaProvider`(floating 레이어 headless는 `@seed-design/lynx-react-floating`의 재export)로 감싸고 `container`를 넘긴다. `container`가 있으면 `SeedProvider`의 `windowSafeAreaInsets`가 하위 트리의 safe area가 된다. Positioner가 직접 inset을 읽으면(Dialog 계열의 padding) 읽는 컴포넌트를 Provider 안쪽 자식으로 분리한다 → 같은 컴포넌트에서 감싸면 바깥 값을 읽는다.
- `boundingClientRect`의 `relativeTo: "screen"` 기준이 플랫폼마다 다르다(iOS는 화면, Android는 Lynx view 기준). 위치는 레이어 rect를 뺀 레이어 기준 좌표로 계산한다(Menu·Select의 `overlayRect` 방식).
- `overlayViewProps.visible`은 `OverlayView`의 `overlayLevel` 지연 표시(첫 2 frame 숨김, lynx-ui가 밝힌 Android 예외 회피)를 덮어쓴다 → 닫힌 동안 mount를 유지할 때만 `visible: false`를 넘기고 열 때는 넘기지 않는다. view 모드는 `visible`이 없으므로 레이어에 `display: none`을 준다. 숨길 때 레이어 안 `bindlayoutchange`가 0 크기로 오므로 측정에 쓰지 않는다.
- `binddismissoverlay`는 `<overlay>`가 `visible=false`가 될 때마다 온다. 소비자가 `visible: false`로 숨길 때와, iOS에서 `overlayLevel`을 지정해 mount한 직후(지연 표시 전)에도 온다 → 이 둘을 `"dismiss"` reason으로 처리하지 않는다.
- Android 뒤로 가기는 overlay 모드에서 `bindrequestclose`로 오고 페이지는 남는다. view 모드에는 `binddismissoverlay`·`bindrequestclose`가 없어 레이어를 닫을 수 없고, 뒤로 가기는 host 페이지 자체를 닫는다.

### 애니메이션

- 프레임 기반 → `requestAnimationFrame`을 쓴다. `setInterval`을 쓰지 않는다.
- main thread 애니메이션 → `useMainThreadRef`, `main-thread:ref`, `"main thread"` directive 같은 기존 패턴을 따른다. thread 사이에 공유하는 함수는 각 실행 환경의 directive 규칙을 확인한다.
- 반복 애니메이션 → React state 대신 `setStyleProperty`·`setStyleProperties`로 스타일을 직접 갱신한다.

### commit 테스트

- 컴포넌트를 새로 만들거나 Provider·context·handler 전달을 바꾸면 `<Component>.commits.test.tsx`를 추가·갱신한다. 대상 옆에 두고 다른 테스트와 섞지 않는다 → dual-thread render가 single-thread render의 ref 식별자와 섞인다.
- `render(ui, { enableMainThread: true, enableBackgroundThread: true })`를 `@seed-design/lynx-vitest-config/commits`의 `measureCommits`로 감싸 센다. helper는 hydration commit을 빼고 `{ total, nonEmpty, bytes }`를 돌려준다.
- 빈 commit도 native 왕복 비용이다 → `nonEmpty`만 보지 말고 `total`을 고정한다.
- 단언은 `toMatchObject({ total, nonEmpty })`로 쓴다 → `toEqual`은 `bytes`까지 고정한다.
- 해당하는 시나리오만 둔다.
  - mount: hydration 이후 mount로 잰다. `render()`는 hydration 전 commit을 hydration 하나로 합치므로, 빈 `<view />`를 `render`한 뒤 `measureCommits(() => view.rerender(<대상 />))`로 mount한다. 항목 N개를 mount하고 `layoutchange`·`load` 같은 native 이벤트를 기기처럼 요소마다 따로 발화해 정착까지 센다. N에 비례하지 않아야 하며 정확한 횟수를 고정한다.
  - 값이 바뀌지 않는 입력: 정착한 뒤 같은 값의 native 이벤트(같은 폭 `layoutchange`, `load` 재발화)를 다시 보내면 `total`이 0이다.
  - 같은 props로 rerender: `nonEmpty`가 0이고 `total`을 고정한다. 부모 rerender가 보내는 빈 commit 1회는 구조상 남는다.
  - 대표 상호작용 1회(선택·토글·열기): 횟수를 고정한다.
- `bytes`(`payload.data` 길이 합)는 절대값으로 고정하지 않는다. 항목 수를 바꿔 재는 상호작용에서 patch 크기가 항목 수에 비례하지 않는다는 상대 비교에만 쓴다 → `Tabs.commits.test.tsx`.
- 지금 불변식을 만족하지 못하면 목표 불변식을 `it.fails`로 쓰고, 같은 시나리오의 현재 값을 일반 `it`(`currently …`)으로 바로 옆에 고정한다 → 값이 더 나빠지면 `it`이 깨지고, 최적화하면 둘 다 깨져 알린다. 원인 위치는 주석에 남기고 수치는 단언과 겹치므로 쓰지 않는다. 측정 코드는 파일 안의 작은 함수로 공유한다.
- 기댓값은 개발 버전(lockfile의 `@lynx-js/react` 0.125.x)에서 잰 값 하나로 고정하고 버전별로 나누지 않는다. `createLynxVitestConfig`가 다른 버전에서는 commit 테스트를 제외한다 → peer 하한 matrix(0.117.0)는 commit 테스트를 돌리지 않는다. 개발 버전을 바꾸면 `packages/lynx-vitest-config/src/index.mjs`의 기준 버전을 함께 바꾸고 기댓값을 다시 잰다. 값은 lockfile 설치 그대로 `bun utils:build && bun lynx-headless:build` 뒤 `bun test:lynx-react`로 잰다.
- `bun lynx:commits`는 워킹 트리의 commit 테스트를 기준(기본 `origin/dev`와의 merge-base)과 현재 소스에서 각각 실행해 측정값을 비교한다. 두 쪽 모두 각자의 lockfile 버전으로 잰다. 기준은 임시 복사본에 설치하고, 현재 소스는 워킹 트리의 설치 그대로 빌드해 잰다. 회귀가 있거나 현재 테스트가 실패하면 exit 1이다.
  - 기준이 개발 버전을 설치하지 않으면 commit 테스트가 제외되어 측정값이 없다 → 표 없이 exit 1로 끝난다. 기준은 `--base` 브랜치의 tip이 아니라 HEAD와의 merge-base다 → HEAD와의 merge-base가 개발 버전을 설치하는 브랜치를 `--base`로 넘기고, 그런 공통 조상이 없으면 개발 버전을 설치하는 커밋 위로 rebase한다.
  - 같은 checkout에서 동시에 두 번 실행하지 않는다. 현재 소스를 워킹 트리에서 그대로 빌드하고 기준 복사본 디렉터리도 checkout마다 하나다 → 앞선 실행이 끝난 뒤 실행하고, 병렬로 재려면 다른 worktree에서 실행한다.
  - `회귀` → 이번 변경에서 늘었다. 고치거나 원인을 밝힌다. `변화 없음` → 기준에도 같은 값이라 이번 변경의 회귀가 아니다.
  - `기준 측정 없음` → 시나리오가 기준 소스에 없는 API를 쓰거나 기준에서 앞 단언이 실패해 그 측정까지 가지 못했다. 비교할 수 없으니 현재 값만 본다.
  - 스택 브랜치는 `--base <부모 브랜치>`로 부모 대비 변화를 본다.
- 같은 이벤트 key에 Main Thread handler가 있으면 테스트 런타임이 Background handler를 부르지 않는다 → `Tabs.commits.test.tsx`처럼 `useScaleFeedback`의 `main-thread:bindlayoutchange`를 mock에서 뺀다.

### 웹과의 차이 문서화

- Lynx가 지원하지 않는 prop → 타입에서 `Omit`하고 `@platform Lynx` JSDoc을 단다.
- Lynx 지원 범위를 바꿈 → `docs/content/lynx/components/<component>.mdx`도 확인한다.
- frontmatter `compatibility.lynx` → 확정된 Lynx Engine 최소 버전과 XElement가 있을 때만 쓴다.
