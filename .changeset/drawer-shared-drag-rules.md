---
"@seed-design/react-drawer": patch
"@seed-design/react": patch
---

Fix Drawer and BottomSheet drag edge cases. The drag now runs on the rules the Lynx BottomSheet shares, which changes these cases of `Drawer.Root` and `BottomSheet.Root` (also `bottomSheetRootProps` of `ResponsiveDialog.Root`):

- With exactly one entry in `snapPoints`, the sheet drags like a sheet without snap points. A release closes it when it moved `closeThreshold` of its size toward closing or moved fast toward closing, and once a drag has started the sheet resists being pulled above the snap point. Before, a slow drag never closed it. `onRelease` receives `false` when it closes.
- A fast short release toward closing from the first snap point now closes the sheet, or returns it to the first snap point when `dismissible={false}`. Before, it moved to a snap point that does not exist.
- Dragging past the highest snap point holds the sheet there instead of freezing it at the last drawn position. With `dismissible={false}`, the sheet stops at the lowest snap point whichever snap point the drag started from.
- Every drag that moved the sheet snaps or closes on release. Before, some releases left the sheet where it was.
- A release with no elapsed time counts as zero velocity instead of an infinite one.
- A vertical sheet without snap points that has not been dragged yet (it has no computed transform) now applies the 100ms scroll lock like a sheet resting fully open. After a move toward opening is blocked, moves that follow within 100ms stay blocked. Before, the next move toward closing dragged it.
- `onDrag` returned by `useDrawer` runs the direction test itself (10px slop for touch, 2px for mouse, the angle check within the slop, and contacts rejected past it). Before, only `Drawer.Content` ran it.
