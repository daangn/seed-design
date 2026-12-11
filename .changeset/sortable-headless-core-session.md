---
"@seed-design/headless-core": patch
"@seed-design/lynx-react-sortable": patch
---

Internal change: Lynx `Sortable` drag math (target index, item offsets, edge auto-scroll start) now comes from the sort session in `@seed-design/headless-core`. Behavior and public API are unchanged.
