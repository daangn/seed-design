---
"@seed-design/lynx-react-slider": patch
---

Slider value math and the drag session now come from `@seed-design/headless-core`. Two edge cases change:

- `minStepsBetweenThumbs` no longer rounds the distance between thumbs to the decimal count of `step`. With `max={99.5}` and `step={10}`, thumbs at `90` and `99.5` are `9.5` apart and no longer count as one step. Floating point error is still tolerated, so `0.3 - 0.2` counts as one step of `0.1`.
- `onValuesCommit` receives the values at release, including a thumb the parent changed during the drag.
