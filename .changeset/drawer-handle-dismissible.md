---
"@seed-design/react-drawer": patch
"@seed-design/react": patch
---

Fix tapping the Drawer and BottomSheet handle. Without snap points, a tap now closes a dismissible sheet and leaves a `dismissible={false}` sheet open; before, it did the opposite. On the last snap point of a `dismissible={false}` sheet, a tap no longer calls `setActiveSnapPoint` with `undefined`.
