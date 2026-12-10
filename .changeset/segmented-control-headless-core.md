---
"@seed-design/react-segmented-control": patch
"@seed-design/lynx-react-segmented-control": patch
---

Internal change: SegmentedControl state now comes from `segmentedControlPrimitive` in `@seed-design/headless-core`. In React, uncontrolled `onValueChange` is now called synchronously inside the event handler instead of in an effect after commit. In Lynx, selecting an item under an uncontrolled `SegmentedControlRoot` re-renders only the root view that holds the `--segment-index` style, not `SegmentedControlRoot`, its Provider, or unaffected items.
