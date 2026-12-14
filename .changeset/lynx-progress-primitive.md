---
"@seed-design/lynx-react-progress": minor
"@seed-design/lynx-react": minor
---

`useProgress` and `useProgressCircleContext` now return `phase`, typed as the new `ProgressPhase` export, as React ProgressCircle exposes `data-progress-state`: `"indeterminate"` without a numeric `value`, `"complete"` when `value` equals `maxValue` (even outside the range), and `"loading"` otherwise. With `minValue={0}` and `maxValue={1}`, `value={1}` is `"complete"` and `value={2}` is `"loading"`.

Internal change: Progress state now comes from `progressPrimitive` in `@seed-design/headless-core` through `@seed-design/lynx-react-create-parts`, and the `mainThreadProgress` arc of `ProgressCircle` uses `progressPercent` instead of its own copy of the percent rule.
