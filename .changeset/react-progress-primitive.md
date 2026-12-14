---
"@seed-design/react-progress": patch
---

Internal change: ProgressCircle now reads its state from `progressPrimitive` in `@seed-design/headless-core` through `@seed-design/react-create-parts`, and `data-progress-state` comes from the shared phase rule. Rendered attributes and public API are unchanged.
