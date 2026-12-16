---
"@seed-design/react-menu": patch
"@seed-design/react": patch
---

Menu: `disabled` on `Menu.Root` now disables every item too, as it already does in Lynx. While the root is disabled, items get `data-disabled` and `aria-disabled="true"`, `MenuItem`'s `onClick` is not called, and keyboard navigation skips them. An open menu can still close.

Internal change: React Menu open state and the open guard for `disabled` now come from `menuPrimitive` in `@seed-design/headless-core`. Uncontrolled `onOpenChange` is now called synchronously inside the event handler instead of in an effect after commit.
