# packages/lynx-examples

Lynx 문서 예제(`src/<component>/<scenario>.tsx`)와 discovery·ID 계약·호스트 배치 규칙, `examples/lynx-spa`가 쓰는 catalog Rsbuild 플러그인을 제공하는 private 소스 패키지다. 예제 작성 규칙은 `src/AGENTS.md`에 있다. 빌드 산출물 없이 docs와 lynx-spa가 `.ts`를 그대로 import한다. 사이트 게시 파이프라인은 `docs/scripts/lynx-examples`에 남는다.

## 검증

- tooling 테스트 → `bun test packages/lynx-examples`
- 시나리오 테스트(`tests/`, Rstest) → 이 디렉터리에서 `bun run test <컴포넌트>`. 스냅숏 갱신은 `bun run test <컴포넌트> -u`, CI와 같은 비교는 `CI=1 bun run test`. 루트 `bun test:lynx-react`에 포함된다. headless를 고쳤으면 `bun lynx-headless:build`를 먼저 실행한다
- 타입 → `bun --filter @seed-design/lynx-examples typecheck`(예제는 `tsconfig.json`, 시나리오 테스트는 `tsconfig.test.json`, `tooling/`은 `tsconfig.tooling.json`)
- 소비자 → `bun --filter lynx-spa build`, `bun --filter @seed-design/docs build:lynx-examples`

## 규칙

- 저장소 경로는 `tooling/paths.ts`에서만 선언한다. 예제가 import하는 `@/components/ui`의 대상(`LYNX_REGISTRY_UI_DIRECTORY`)도 여기서 정하고, docs `lynx.config.ts`와 `pluginLynxExamples`가 함께 쓴다 → 소비자 config에 같은 alias 경로를 따로 쓰지 않는다.
- `LYNX_REGISTRY_UI_DIRECTORY`가 docs를 가리키는 것은 의도한 예외다. registry snippet은 CLI registry 원천이라 docs가 소유한다 → docs를 이 패키지의 의존성으로 추가하지 않는다. 순환 의존이 생긴다.
- `prepare-workspace` script는 docs의 `prepare:lynx-workspace`와 lynx-spa의 `dev`·`build`가 `bun --filter @seed-design/lynx-examples prepare-workspace`로 실행한다 → 동작을 바꾸면 두 `package.json`의 호출을 함께 확인한다.
- `src/catalog.ts`는 `pluginLynxExamples`가 만드는 가상 module 경로다 → 디스크에 같은 이름의 파일을 만들지 않는다.
- 예제 ID(`lynx/<component>/<scenario>`)는 docs manifest key, MDX `name`, Probelynx ID의 원천이다 → `discovery.ts`의 ID 규칙을 바꾸지 않는다.

### 시나리오 테스트

예제마다 렌더·commit 수를 `tests/<component>.test.tsx`가 스냅숏으로 남긴다. 측정 규칙·스냅숏 읽는 법·이상 신호는 [`packages/lynx-react/AGENTS.md`「렌더 스냅숏」](../lynx-react/AGENTS.md#렌더-스냅숏)을 따른다. 본보기는 `tests/switch.test.tsx`(정적·토글·disabled)와 `tests/dialog.test.tsx`(열기·닫기)다.

- 컴포넌트 디렉터리마다 테스트 파일 하나를 둔다. `src/` 안에 두지 않는다 → discovery가 `.tsx`를 예제로 읽는다.
- `describeScenarios("<component>", import.meta.glob("../src/<component>/*.tsx", { eager: true }), cases)`로 쓴다. `cases`는 시나리오 파일 이름(확장자 없이)마다 케이스 하나다. 케이스가 빠지거나 남으면 `has a case for every scenario`가 실패한다 → 예제를 추가·삭제·이름 변경하면 케이스도 함께 고친다.
- harness(`tests/scenarios.tsx`)가 시나리오마다 dual-thread mount(`"mount"`)와 같은 element rerender(`"rerender"`)를 잰 뒤 케이스를 실행한다. 케이스는 상호작용만 쓴다.
- 케이스는 예제가 보여 주려는 동작을 하나씩 `await expectRenderSnapshot(() => fireEvent.tap(...), "<hint>")`로 잰다. 토글, 열기·닫기, 선택, 값 변경, disabled 대상 탭(0이어야 한다) 등이다. 여러 동작이면 순서대로 모두 잰다. 같은 동작을 하는 대상이 여럿이면(두 Dialog의 열기 등) 각각 잰다.
- 보여 줄 상호작용이 없는 예제(tone·size·긴 label 등 정적 변형)만 `mountOnly`를 쓴다. 빈 함수로 대신하지 않는다.
- 측정 뒤 결과 상태(열림 수, 선택됨 등)를 단언해 상호작용이 실제로 일어났는지 확인한다.
- 대상은 `getByText(view, "<보이는 글자>")`나 `getByLabel(view, "<accessibility-label>")`로 찾는다. 탭 이벤트는 조상의 `bindtap`까지 올라간다.
- `expectRenderSnapshot`은 테스트 파일에서 직접 import해 `await`한다. 측정을 helper로 감싸도 `return expectRenderSnapshot(...)`처럼 promise를 돌려주고 호출부에서 `await`한다.
- presence 열기·닫기처럼 `lynx.requestAnimationFrame`으로 진행하는 동작은 측정이 남은 frame까지 기다린다 → 케이스에서 frame을 직접 돌리지 않는다.
- 예제를 측정에 맞춰 바꾸지 않는다 → 예제는 문서에 보이는 코드다. 이상 신호는 컴포넌트·headless에서 고치거나 원인 위치와 함께 보고한다.
