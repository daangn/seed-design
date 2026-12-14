---
"@seed-design/react-field": patch
"@seed-design/react-text-field": patch
"@seed-design/react": patch
---

Internal change: Field focus and TextField value and focus now come from `fieldPrimitive` and `textFieldPrimitive` in `@seed-design/headless-core`, and `useTextFieldWithGraphemes` keeps its value and counts graphemes with `textFieldPrimitive` instead of its own state. `@seed-design/react-text-field` no longer depends on `@radix-ui/react-use-controllable-state`. In TextField, uncontrolled `onValueChange` is now called synchronously inside the change event handler instead of in an effect after commit. An uncontrolled input still receives `defaultValue`, so a form reset restores it.
