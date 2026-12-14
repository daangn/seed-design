---
"@seed-design/lynx-react-segmented-text-input": minor
"@seed-design/lynx-react": minor
---

Inside a `FieldRoot`, SegmentedTextInput now merges the Field state with `inheritField`, as TextField and React SegmentedTextInput do: `disabled` and `readOnly` apply when either the Root or the Field sets them, so `disabled={false}` or `readOnly={false}` on the Root inside a disabled or read-only Field no longer enables it. `invalid` and `required` set on the Root still take precedence over the Field.

Internal change: SegmentedTextInput value and focus now come from `segmentedTextInputPrimitive` in `@seed-design/headless-core`, and each segment subscribes to its own slot of the primitive. `valuesStore` keeps its contract. In controlled mode, a change the parent does not accept no longer becomes the base of the next update once the current tick ends; the next update builds on the `value` prop.
