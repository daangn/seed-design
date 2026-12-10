---
"@seed-design/lynx-react-bottom-sheet": patch
---

Internal change: Lynx BottomSheet now records its open state, active snap index, and enter and exit phases in a sheet primitive from `@seed-design/headless-core`. The sheet engine still renders and animates the sheet, and `onOpenChange` still skips changes made through the Root ref. No behavior or render count changes.
