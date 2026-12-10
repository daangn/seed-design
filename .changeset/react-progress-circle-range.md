---
"@seed-design/react-progress": patch
"@seed-design/react": patch
---

Fix `ProgressCircle` ignoring custom `minValue` and `maxValue`. The progress, `aria-valuemin`, `aria-valuemax`, `aria-valuetext`, and `data-progress-state="complete"` now follow the given range instead of 0–100.

`ProgressCircle` now keeps the percent within 0–100 like Lynx: a `value` below `minValue` or above `maxValue` renders as 0% or 100% and `aria-valuetext` reads `"0 percent"` or `"100 percent"`, and equal `minValue` and `maxValue` give 0% instead of `NaN`. `aria-valuenow` still reports the raw `value`. `ProgressCircle.Range` is hidden only at 0%, so a `value` of 0 inside a range such as -10–10 now draws its arc.
