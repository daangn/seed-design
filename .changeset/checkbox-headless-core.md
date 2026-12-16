---
"@seed-design/react-checkbox": patch
"@seed-design/lynx-react-checkbox": patch
---

Internal change: Checkbox state now comes from `checkboxPrimitive` in `@seed-design/headless-core`. In React, uncontrolled `onCheckedChange` is now called synchronously inside the event handler instead of in an effect after commit.
