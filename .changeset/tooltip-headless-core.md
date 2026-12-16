---
"@seed-design/react-tooltip": patch
---

Internal change: Tooltip open state now comes from `tooltipPrimitive` in `@seed-design/headless-core` through `@seed-design/react-create-parts`. Uncontrolled `onOpenChange` is now called synchronously inside the event handler instead of in an effect after commit.
