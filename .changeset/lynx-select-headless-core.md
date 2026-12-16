---
"@seed-design/lynx-react-select": patch
"@seed-design/lynx-react": patch
---

Internal change: Lynx Select open state, selected value, the open and select guard for `disabled` and `readOnly`, the item lock while the root is `disabled` or `readOnly`, and the mount kept during the exit transition now come from `selectPrimitive` and `createPresence` in `@seed-design/headless-core`. Opening mounts the Positioner in the same render, so opening and selecting render Select parts fewer times. Each item subscribes to its own selected state.
