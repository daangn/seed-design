---
"@seed-design/lynx-react-dialog": minor
"@seed-design/lynx-react": minor
---

Dialog and AlertDialog: `onOpenChange` is no longer called when Trigger, CloseButton, or Backdrop requests the open state the dialog already has. Before, every request called it, so tapping Trigger on an open dialog called `onOpenChange(true)`.

Internal change: Lynx Dialog open state now comes from `dialogPrimitive` in `@seed-design/headless-core`, and `@lynx-js/lynx-ui-dialog` is driven in controlled mode. Backdrop `clickToClose` is judged by the same outside-press rule as React `closeOnInteractOutside`. An uncontrolled open or close renders `DialogRoot` one more time; the commit count is unchanged.
