---
"@seed-design/headless-core": patch
---

`PullConfig` no longer accepts `rubberBand`, and the `PullRubberBand` type is removed. Every pull resists past `max(indicatorSize, threshold)` with `pullRubberBand`, so React and Lynx share one rule.
