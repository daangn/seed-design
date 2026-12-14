---
"@seed-design/lynx-react-dialog": minor
"@seed-design/lynx-react": minor
---

Dialog and AlertDialog: `onOpenChange` is no longer called when Trigger, CloseButton, or Backdrop requests the open state the dialog already has. Before, every request called it, so tapping Trigger on an open dialog called `onOpenChange(true)`.

Dialog and AlertDialog: closing a dialog within 8 frames of opening it, before Backdrop and Content start their enter transition, now unmounts it at once. Before, the layer stayed mounted with `ui-closed`. Closing while the enter transition runs, or opening again while the exit transition runs, no longer leaves the layer mounted or stops later `onOpen` and `onClose` calls.

Dialog and AlertDialog: opening again while the exit transition runs shows Backdrop and Content as `ui-closed` for 8 frames, and Trigger and CloseButton accept taps during those frames. Before, they stayed `ui-leaving` and busy. Backdrop and Content now finish each enter and exit together: a part whose animation ends first keeps its `ui-entering` or `ui-leaving` class until the other part ends. Backdrop and Content now mount in the same commit as the layer, including the first screen of a dialog created open, with `ui-closed`. Before, they mounted one or two commits later. Trigger and CloseButton no longer provide the `ButtonContext` of `@lynx-js/lynx-ui-button`; read `active`, `busy` and `disabled` from their function children instead.

Internal change: `@seed-design/lynx-react-dialog` no longer depends on `@lynx-js/lynx-ui-dialog`. Open state and the enter and exit phases now come from `dialogPrimitive` and `createPresence` in `@seed-design/headless-core`, and Positioner renders `OverlayView` from `@lynx-js/lynx-ui-overlay` directly. Parts keep the native elements and `ui-*` state classes of lynx-ui, and opening and closing render fewer components. Backdrop `clickToClose` is judged by the same outside-press rule as React `closeOnInteractOutside`.
