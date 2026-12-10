---
"@seed-design/lynx-react-radio-group": minor
"@seed-design/lynx-react-segmented-control": minor
"@seed-design/lynx-react-create-parts": patch
"@seed-design/lynx-react": patch
---

The headless `pressed` state of `RadioGroup` items and `SegmentedControl` items is now decided on the Main Thread, like `useCheckbox`.

- With `SeedProvider` `pressDelay` set above 0, `pressed` inside a scroll container turns on after that delay. A touch that starts scrolling before the delay never shows `pressed`, and moving more than 10px cancels it.
- A tap shorter than the delay shows `pressed` briefly on release.
- Outside a scroll container, or without a positive `pressDelay`, `pressed` turns on immediately and movement does not cancel it.
- The Background Thread renders only when `pressed` changes.

`useRadioGroupItem`, `useSegmentedControlItem`, `RadioGroup.Item`, and `SegmentedControl.Item` accept `mainThreadOnPressedChange`, a Main Thread function that follows the same press decision, such as Scale Feedback's `mainThreadOnPressedChange`. They also accept `main-thread:bindtouchmove` and run it together with the move cancel.

The styled `RadioGroup.Item`, `Chip.RadioItem`, `List.RadioItem`, `RadioSelectBox.Item`, and `SegmentedControl.Item` already followed the Main Thread decision. They now take `pressed` and Scale Feedback from the headless item hook instead of a second press handler, with no visible change.
