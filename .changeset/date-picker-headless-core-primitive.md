---
"@seed-design/headless-core": patch
"@seed-design/react-date-picker": patch
---

Internal change: `DatePicker` selection, view date, and year/month wheel state now come from `datePickerPrimitive` in `@seed-design/headless-core`. In React, uncontrolled `onValueChange` and `onViewDateChange` are now called synchronously inside the event handler instead of in an effect after commit.
