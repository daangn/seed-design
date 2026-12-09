---
"@seed-design/react": patch
"@seed-design/lynx-react": patch
"@seed-design/lynx-react-text-field": patch
---

Unify Field state inheritance across controls using `inheritField`:

- `disabled` and `readOnly` now merge with logical OR (`control || field`), so passing `disabled={false}` or `readOnly={false}` on a control inside a disabled/read-only Field keeps it disabled/read-only (affects Lynx TextField, Select, AttachmentInput, and React TextFieldTextarea).
- `invalid` and `required` now merge with nullish coalescing (`control ?? field`), so passing `invalid={false}` or `required={false}` on a control inside an invalid/required Field overrides the Field state (affects React TextField and SegmentedTextInput).
- Fixed a bug in React TextField and AttachmentInput where `disabled` or `readOnly` set only on the control inside a default Field was overwritten by the Field's default `false` on the native input.
