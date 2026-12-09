---
"@seed-design/react-switch": patch
"@seed-design/lynx-react-switch": patch
"@seed-design/react-toggle": patch
"@seed-design/lynx-react-toggle": patch
---

Internal change: Switch and Toggle state now comes from `switchPrimitive` and `togglePrimitive` in `@seed-design/headless-core`. In React, uncontrolled change callbacks are now called synchronously inside the event handler instead of in an effect after commit.
