---
"@seed-design/react-quantity-picker": patch
"@seed-design/lynx-react-quantity-picker": patch
"@seed-design/lynx-react-progress": patch
"@seed-design/lynx-react": patch
---

Internal change: QuantityPicker state now comes from `quantityPickerPrimitive` and Progress percent from `progressPercent` in `@seed-design/headless-core`. In React, uncontrolled `onValueChange` is now called synchronously inside the event handler instead of in an effect after commit.

In Lynx, the `pressed` state of `QuantityPicker.DecrementButton` and `QuantityPicker.IncrementButton` (and of `useQuantityPickerDecrementButton` and `useQuantityPickerIncrementButton`) is now decided on the Main Thread and follows the same rules as Scale Feedback: with a positive `pressDelay` on `SeedProvider`, a press inside a scroll container turns on after the delay and is cancelled by scrolling or moving more than 10px.

`useQuantityPickerDecrementButton` and `useQuantityPickerIncrementButton` now accept `main-thread:bindtouchmove`, which runs together with the press move cancel. `QuantityPicker.DecrementButton` and `QuantityPicker.IncrementButton` pass it to them.
