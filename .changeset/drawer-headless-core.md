---
"@seed-design/react-drawer": patch
---

Internal change: Drawer open state and active snap point now come from a sheet primitive in `@seed-design/headless-core`. Uncontrolled `onOpenChange` and `setActiveSnapPoint` are now called synchronously inside the event handler instead of in an effect after commit.
