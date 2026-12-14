---
"@seed-design/headless-core": patch
---

Add internal `sliderPrimitive`, `pullToRefreshPrimitive`, `pullIndicatorValue`, and `progressPrimitive`. Slider snaps and sorts default and controlled values with `normalizeSliderValues`, owns the press session with the pressed thumb and whether it slides, ignores user input while `disabled` or `readOnly`, and does not commit a press that ends while `disabled` or `readOnly`. PullToRefresh mirrors the phase of the pull session. `progressPercent` now also returns a `phase`, which is `complete` when the value equals `maxValue`.
