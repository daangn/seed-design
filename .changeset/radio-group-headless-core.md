---
"@seed-design/react-radio-group": patch
"@seed-design/lynx-react-radio-group": patch
---

Internal change: RadioGroup state now comes from `radioGroupPrimitive` in `@seed-design/headless-core`. In React, uncontrolled `onValueChange` is now called synchronously inside the event handler instead of in an effect after commit. In Lynx, selecting an item under an uncontrolled `RadioGroupRoot` no longer re-renders `RadioGroupRoot`; items subscribe only to their own keyed `item` slot.
