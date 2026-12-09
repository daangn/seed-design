# packages/lynx-react-headless

`@seed-design/lynx-react`가 조합하는 Lynx headless 패키지 모음이다. 패키지마다 공개 hook·컴포넌트와 테스트를 따로 둔다.

## 검증

- 패키지 하나 → 그 패키지 디렉터리에서 `bun run test`. 렌더 스냅숏 갱신은 `bun run test <경로 일부> -u`, CI와 같은 비교는 `CI=1 bun run test`
- 전체 → 루트 `bun test:lynx-react`. headless를 고쳤으면 `bun lynx-headless:build`를 먼저 실행한다 → `@seed-design/lynx-react`·`@seed-design/lynx-examples` 테스트가 `lib/`를 import한다

## 규칙

- `@seed-design/headless-core`로 옮긴 컴포넌트는 `@seed-design/lynx-react-create-parts`의 `createLynxParts`로 연결한다. 어댑터는 props만 반환하며, intrinsic 요소는 각 컴포넌트 파일이 리터럴 JSX로 렌더링한다.
- floating 레이어(Menu·Select·HelpBubble 등)를 렌더링하는 패키지는 raw `<overlay>`를 쓰지 않는다 → [`packages/lynx-react/AGENTS.md`의 floating 레이어 규칙](../lynx-react/AGENTS.md#floating-레이어)대로 `@lynx-js/lynx-ui-overlay`의 `OverlayView`를 직접 쓴다.

### 렌더 시나리오

측정 방법·스냅숏 읽는 법·이상 신호는 [`packages/lynx-react/AGENTS.md`「렌더 스냅숏」](../lynx-react/AGENTS.md#렌더-스냅숏)을 따른다. 본보기는 `switch/src/Switch.test.tsx`와 `tabs/src/Tabs.test.tsx` 끝의 `describe("<Component> render scenarios")`다.

- 컴포넌트의 주 테스트 파일(`<Component>.test.tsx`) 끝에 `describe("<Component> render scenarios")` 블록을 하나 둔다. 기존 동작 단언은 그대로 두고 블록만 더한다.
- 블록의 시나리오: mount, 같은 props rerender, 그리고 공개 API가 드러내는 상태 전이마다 하나. 그 컴포넌트에 있는 것만 둔다.
  - uncontrolled 상호작용(tap·press·release 등)
  - controlled 값 변경(부모 state를 거친 상호작용, 부모가 prop만 바꾸는 경우)
  - disabled 상태의 상호작용 → 렌더·commit이 0이어야 한다
  - native 측정 입력(`layoutchange` 등): 첫 측정과 같은 값 재발화(0이어야 한다)
  - 그 밖의 공개 동작(carousel swipe, 열기·닫기 등)
- 항목 목록을 렌더하는 컴포넌트(Tabs·RadioGroup·SegmentedControl 등)는 항목 수를 바꿔(`it.each([3, 6])`) 같은 상호작용을 잰다 → 비례하는 렌더·commit이 두 스냅숏의 차이로 드러난다.
- 시나리오마다 `it` 하나로 mount부터 전이까지 이어서 잰다. 같은 `it`에서 `render()`를 두 번 하지 않는다 → 앞 트리 정리가 두 번째 mount에 섞인다. 다른 시작 상태가 필요하면 `it`을 나눈다.
- 측정 뒤에 결과 상태(선택됨, checked 등)를 단언해 상호작용이 실제로 일어났는지 확인한다.
- `render`·`renderHook`을 쓰는 다른 테스트 파일(hook 테스트, `*.main-thread.test.tsx` 등)도 파일마다 대표 전이를 하나 이상 `expectRenderSnapshot`으로 잰다. 기존 테스트의 상호작용 한 줄(`act(...)`, `fireEvent...` 뒤 `await waitSchedule()`)을 `await expectRenderSnapshot(() => ..., "<hint>")`로 감싸고 단언은 바꾸지 않는다. Main Thread만 움직여야 하는 입력(drag offset 등)은 렌더·commit이 0인지 보이도록 잰다.
