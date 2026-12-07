/**
 * `action`을 실행하고 commit이 더 생기지 않을 때까지 기다리며 그 사이의 렌더·commit 수를 테스트 파일 옆 `__snapshots__/`와 비교한다.
 * 스냅숏은 `{ renders, commits: { total, nonEmpty } }`다.
 * - `renders`: background thread 함수 컴포넌트 렌더 수. 컴포넌트 이름(`displayName` 우선)이 키이고 키는 정렬되어 있다.
 * - `commits`: `rLynxChange` 수. hydration commit도 센다. `nonEmpty`는 snapshot patch나 Main Thread 함수 호출을 실은 commit 수다.
 * - `total`: 같은 테스트에서 두 번째 호출부터 붙는다. 그 테스트의 첫 호출부터 이번 호출까지 `renders`·`commits`를 더한 값이다.
 *
 * 반드시 `await`한다. 개발 버전이 아닌 `@lynx-js/react`(peer 하한 matrix)에서는 `action`만 실행하고 비교하지 않는다.
 *
 * @param hint 스냅숏 이름에 붙는 측정 구간 이름(`toMatchSnapshot(hint)`). 예: `"mount"`, `"rerender"`, `"toggle on"`.
 */
export function expectRenderSnapshot(action: () => unknown, hint?: string): Promise<void>;
