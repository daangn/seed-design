# packages/utils/headless-parity

React·Lynx 헤드리스가 같은 입력에 같게 동작하는지 확인하는 시나리오와 실행기다. 배포하지 않는 private 패키지이며, 각 헤드리스 패키지의 `src/<Component>.parity.test.tsx`가 플랫폼별 harness로 시나리오를 실행한다.

## 검증

- 시나리오·실행기 → `bun --filter @seed-design/headless-parity typecheck && bun headless:test && bun test:lynx-react`
- harness 하나 → React는 `bun test packages/react-headless/<name>/src/<Component>.parity.test.tsx`, Lynx는 그 패키지에서 `bun run test src/<Component>.parity.test.tsx`

## 규칙

- 시나리오는 `src/<component>.ts`에 `defineScenarios`로 쓰고 `src/index.ts`에서 export한다. React·Lynx 패키지에 `<Component>.parity.test.tsx`를 하나씩 두고 `runScenarios(scenarios, harness, { describe, it, expect })`로 실행한다. devDependency는 `bun add -d '@seed-design/headless-parity@workspace:*'`로 추가한다.
- `slots`의 key는 core slot 상태 key를 쓴다 → 플랫폼 속성 이름(`data-checked`, `accessibility-value`)은 harness의 `readSlot`이 바꾼다. 네이티브 속성이 상태를 그대로 담으면 그것을 읽고, 없으면 공개 context를 읽는다. `readSlot`은 시나리오가 비교하는 key를 모두 돌려준다 → context를 텍스트로 옮길 때는 `undefined`를 `null`로 직렬화했다가 되돌린다.
- 콜백은 `callbacks`에 플랫폼 중립 인자로 정규화해 적는다. 한쪽 플랫폼만 주는 인자(React의 `event` 등)는 비교하지 않는다.
- step은 지금 시나리오가 쓰는 것만 둔다(`press`, `dismiss`, `setProps`, `advance`, `expect`). 새 step이 필요하면 실행기와 쓰는 harness에 함께 추가한다.
- 두 플랫폼 결과가 다르면 시나리오나 harness를 맞추지 않는다 → `skip: { react | lynx: "이유" }`로 남기고, 버그로 보이면 별도 이슈로 고친다.
- 시나리오를 고치면 기대값 하나를 일부러 틀리게 바꿔 두 플랫폼 테스트가 모두 실패하는지 확인한다.
