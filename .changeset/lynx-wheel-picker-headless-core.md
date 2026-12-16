---
"@seed-design/lynx-react": patch
---

Internal change: Lynx WheelPicker column value now comes from `wheelPickerPrimitive` in `@seed-design/headless-core` through `@seed-design/lynx-react-create-parts`, under the same `disabled` and `readOnly` rule as React: a locked column changes no value and reports no `onIndexChange`. Render and commit counts are unchanged.
