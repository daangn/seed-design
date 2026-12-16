---
"@seed-design/react-navigation-menu": patch
---

Internal change: NavigationMenu's open item now comes from `navigationMenuPrimitive` in `@seed-design/headless-core` through `@seed-design/react-create-parts`. Uncontrolled `onValueChange` is now called synchronously inside the event handler instead of in an effect after commit.
