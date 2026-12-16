---
"@seed-design/react-segmented-text-input": patch
"@seed-design/react": patch
---

Internal change: SegmentedTextInput value and focus now come from `segmentedTextInputPrimitive` in `@seed-design/headless-core`, and `@seed-design/react-segmented-text-input` no longer depends on `@seed-design/react-use-controllable-state`. A missing segment now equals `""`, as in Lynx, so an update that only pads the value with empty segments (for example `[]` to `[""]`) no longer calls `onValueChange`. Uncontrolled `onValueChange` is now called synchronously inside the input event handler instead of in an effect after commit.
