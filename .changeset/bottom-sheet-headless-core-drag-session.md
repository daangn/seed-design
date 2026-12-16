---
"@seed-design/headless-core": patch
---

Internal change: the sheet drag session (`createSheetDrag`, `stepSheetDrag`) implements one set of drag rules that React Drawer and Lynx BottomSheet both use, the rules of the web Drawer. Each platform only converts its pointer or touch events and applies the session's effects.

- One snap offset uses the single snap rules: the sheet follows the pointer toward closing and resists opening, and a release closes it above 400 px/s or past `closeThreshold` of `min(snap offset, viewportSize)`. Two or more snap offsets use the snap rules: a release above 2000 px/s goes to the highest snap or closes unless `sequential`, a release above 400 px/s that moved less than 40% of `viewportSize` moves one snap, and any other release goes to the nearest snap.
- A drag starts after a direction test (10px slop for touch, 2px for mouse; handles skip it) and a drag gate. The gate blocks no-drag areas, lets horizontal sheets through, blocks a vertical sheet for 500ms after `openedAt`, lets a sheet more than 1px below its fully open position through, and otherwise blocks a child that is still deciding, the scroll lock of a sheet drawn within 1px of fully open, a move toward opening, and a scrolled child. The 1px tolerance keeps a sheet at its highest snap fully open when layout rounds the measured `sheetSize` to device pixels above a computed snap offset such as `90%` of the viewport.
- A fast release picks its target by snap offset, so snap offsets may come in any order. It skips snaps at the same offset and unmeasured fit points.
- Inputs carry the time and the pointer kind, and the session computes the release velocity as the average since the contact start in px/s.
- The rubber band, fling projection and angle range options and their exports are removed, and so are `findNearestSheetSnap` and `nextSheetOffset`. `SHEET_CLOSE_THRESHOLD` (0.25) and `SHEET_SCROLL_LOCK_TIMEOUT` (100ms) are exported as driver defaults.
