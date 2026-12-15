---
"@seed-design/lynx-react-text-field": minor
"@seed-design/lynx-react": minor
---

TextField: `maxGraphemeCount` no longer stops typing at the max, as in React. The value can go past the max, and the character count shows the full count, such as `10/8`. Use `slicedValue` from `onValueChange` to keep only the first `maxGraphemeCount` graphemes. `useTextFieldWithGraphemes` no longer returns `nativeInsertionMaxLength` in `textFieldRootProps`; an explicit `nativeInsertionMaxLength` on `TextField.Root` still applies.
