---
"@seed-design/react-side-navigation": patch
---

Internal change: SideNavigation `collapsed` state and the item collapsible's open state now come from `sideNavigationPrimitive` and `collapsiblePrimitive` in `@seed-design/headless-core` through `@seed-design/react-create-parts`. Uncontrolled `onCollapsedChange` and `onOpenChange` are now called synchronously inside the event handler instead of in an effect after commit.
