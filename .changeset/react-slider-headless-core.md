---
"@seed-design/react-slider": patch
"@seed-design/react": patch
---

Slider now calls `onValuesChange` before `onValuesCommit` on every input. Before, a key press or a track click called `onValuesCommit` first, and an uncontrolled Slider called `onValuesChange` in an effect after the commit. `onValuesChange` is now called synchronously in the event handler, in both controlled and uncontrolled mode.

Value math now comes from `@seed-design/headless-core`, which changes these edge cases:

- Values snap to the step grid rounded to the larger decimal count of `min` and `step`. With `min={0.05}`, `max={0.95}` and `step={0.1}`, ArrowRight from `0.05` gives `0.15` instead of a drifted value.
- `minStepsBetweenThumbs` tolerates floating point error, so `0.3 - 0.2` counts as one step of `0.1`.
- When `min` equals `max`, thumb, range, tick and marker positions are `0` instead of `NaN`.
- When `min` is greater than `max`, values snap within the swapped range.
- At the end of a drag, `onValuesCommit` receives the values at release, including a thumb the parent changed during the drag. A key press during a drag commits once, and the release does not commit the older drag value again.
- In controlled mode, a second update in the same tick reads the values the first update set, even before the parent applies them.
