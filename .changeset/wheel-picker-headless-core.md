---
"@seed-design/react-wheel-picker": patch
---

WheelPicker: a `readOnly` or `disabled` column no longer calls `onIndexChange` while a touch or mouse wheel scrolls it, as in Lynx. Before, `onIndexChange` reported the items a read-only column passed before it scrolled back to its value.

Internal change: WheelPicker column value now comes from `wheelPickerPrimitive` in `@seed-design/headless-core` through `@seed-design/react-create-parts`. Uncontrolled `onValueChange` is now called synchronously when the column settles instead of in an effect after commit.
