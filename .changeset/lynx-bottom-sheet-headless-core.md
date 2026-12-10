---
"@seed-design/lynx-react-bottom-sheet": patch
---

Internal change: Lynx BottomSheet now records its open state, active snap index, and enter and exit phases in a sheet primitive from `@seed-design/headless-core`. The sheet engine still renders and animates the sheet, `onOpenChange` still skips changes made through the Root ref, and render counts are unchanged. With a controlled `open`, a second identical request in the same tick (for example two Trigger taps before the parent re-renders) no longer calls `onOpenChange` again.
