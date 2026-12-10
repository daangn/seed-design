---
"@seed-design/react-collapsible": patch
"@seed-design/lynx-react-collapsible": patch
---

Internal change: Collapsible open state now comes from `collapsiblePrimitive` in `@seed-design/headless-core`. In React, the closed content stays rendered until its height transition ends through core presence instead of a local `visible` state, and uncontrolled `onOpenChange` is now called synchronously inside the click handler instead of in an effect after commit. Lynx keeps the content mounted and the trigger's `pressed` state unchanged.
