---
"@seed-design/lynx-react": patch
---

Internal performance change: opening or closing an item in an uncontrolled Lynx `Accordion` no longer re-renders the root or the items whose open state did not change. Only the items that opened or closed re-render, so the work no longer grows with the number of items. Behavior and public API are unchanged.
