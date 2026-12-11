---
"@seed-design/headless-core": patch
"@seed-design/react-date-picker": patch
---

Internal change: `datePickerPrimitive` reads an empty selection kept from another `selectionMode` as an empty array in `multiple` mode, for both the rendered cells and `select`, as the DatePicker did before it moved to the primitive.
