---
"@seed-design/lynx-react-field": patch
"@seed-design/lynx-react-text-field": minor
"@seed-design/lynx-react": minor
---

TextField `focused` now follows only its own input, as in React. Inside a `FieldRoot`, `useTextField().focused` and `useTextFieldContext().focused` no longer turn `true` while another input in the same Field holds focus, and `TextField.Root` no longer shows its focused style then. `useFieldContext().focused` still reports focus of any input in the Field.

Internal change: Lynx Field focus and TextField value and focus now come from `fieldPrimitive` and `textFieldPrimitive` in `@seed-design/headless-core`, and `useTextFieldWithGraphemes` keeps its value and counts graphemes with `textFieldPrimitive` instead of its own state.
