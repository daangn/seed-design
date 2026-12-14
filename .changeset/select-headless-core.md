---
"@seed-design/react-select": patch
"@seed-design/react": patch
---

Select: `disabled` or `readOnly` on `Select.Root` now disables every item too, as it already does in Lynx. While the root is disabled or readOnly, items get `data-disabled` and `aria-disabled="true"`, `isDisabled` is `true`, item clicks are ignored, and keyboard navigation skips them. The trigger keeps its expression: `disabled` sets the native `disabled` attribute, and `readOnly` keeps it focusable with `aria-readonly`. An open list can still close.

Internal change: React Select open state, selected value, and the open and select guard for `disabled` and `readOnly` now come from `selectPrimitive` in `@seed-design/headless-core`. Uncontrolled `onOpenChange` and `onValueChange` are now called synchronously inside the event handler instead of in an effect after commit, and two multiple-select toggles in one render both apply. Selecting an item in a single select now always calls `onValueChange` before `onOpenChange(false)`; before, the order depended on which of `open` and `value` were controlled.
