---
"@seed-design/lynx-react-use-press-tap": minor
"@seed-design/lynx-react-scale-feedback": minor
"@seed-design/lynx-react-checkbox": minor
"@seed-design/lynx-react-create-parts": patch
"@seed-design/lynx-react-keyboard-avoiding-scroll-view": patch
"@seed-design/lynx-react-pull-to-refresh": patch
"@seed-design/lynx-react-select": patch
"@seed-design/lynx-react": patch
---

Scale Feedback and the pressed state of checkbox-based components (`Checkbox`, `List.CheckboxItem`, `CheckSelectBox`, `Chip.Toggle`) are now decided on the Main Thread, and both follow the same decision. Other components keep deciding `pressed` on the Background Thread with `usePressTap`; only their Scale Feedback follows the rules below.

- With `SeedProvider` `scaleFeedbackDelay` set above 0, `pressed` inside a scroll container turns on after that delay. A touch that starts scrolling before the delay never shows `pressed`, and moving more than 10px cancels it.
- A tap shorter than the delay shows `pressed` briefly on release.
- Outside a scroll container, or without a positive `scaleFeedbackDelay`, `pressed` turns on immediately and movement does not cancel it.
- The Background Thread renders only when `pressed` changes.

`@seed-design/lynx-react-use-press-tap` adds `useMainThreadPress`. `@seed-design/lynx-react-scale-feedback` adds `useScaleFeedbackTarget`. `useCheckbox` accepts `mainThreadOnPressedChange`. `KeyboardAvoidingScrollView`, `PullToRefresh`, and `Select` mark their content as a scroll container for these decisions. `Select` items still use `usePressTap`.
