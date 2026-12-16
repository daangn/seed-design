---
"@seed-design/lynx-react-date-picker": patch
---

Internal change: Lynx `useDatePicker` now reads selection, view date, and year/month wheel state from `datePickerPrimitive` in `@seed-design/headless-core`. The return value and callback timing are unchanged.
