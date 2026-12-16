---
"@seed-design/react-dialog": patch
"@seed-design/react": patch
---

Dialog, AlertDialog, and MenuSheet: `setOpen` from `useDialogContext()` now follows `closeOnEscape` and `closeOnInteractOutside` too. While `closeOnEscape` is `false`, `setOpen(false, { reason: "escapeKeyDown" })` keeps the dialog open, and while `closeOnInteractOutside` is `false`, `setOpen(false, { reason: "interactOutside" })` does. Before, only the built-in Escape and outside-press handlers checked them.

Internal change: React Dialog open state and its close rules now come from `dialogPrimitive` in `@seed-design/headless-core`. Uncontrolled `onOpenChange` is now called synchronously inside the event handler instead of in an effect after commit.
