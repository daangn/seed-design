/**
 * Runs `action`, waits until no more commits arrive, and compares the render and commit counts in between with `__snapshots__/` next to the test file.
 * The snapshot is `{ renders, commits: { total, nonEmpty } }`.
 * - `renders`: background-thread function component renders, keyed by component name (`displayName` first) in sorted order.
 * - `commits`: `rLynxChange` count, including the hydration commit. `nonEmpty` counts commits carrying a snapshot patch or a Main Thread function call.
 * - `total`: added from the second call in the same test. Sum of `renders` and `commits` from that test's first call through this one.
 *
 * Always `await` it.
 *
 * @param hint Name of the measured span, appended to the snapshot name (`toMatchSnapshot(hint)`). e.g. `"mount"`, `"rerender"`, `"toggle on"`.
 * @internal
 */
export function expectRenderSnapshot(action: () => unknown, hint?: string): Promise<void>;
