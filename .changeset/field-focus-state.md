---
"@seed-design/react": patch
"@seed-design/react-field": patch
---

Field now reflects focus of the control inside it: `data-focus` and `data-focus-visible` are set on the Field and its parts (label, description, error message, header, footer) while TextField, SegmentedTextInput, AttachmentInput, Select, Slider, Checkbox, Switch, or QuantityPicker holds focus. Previously they stayed unset. The Field recipes have no focus styles, so nothing changes visually unless you style these attributes.
