---
"@seed-design/react-accordion": patch
"@seed-design/lynx-react-accordion": patch
---

Internal change: Accordion state now comes from `accordionPrimitive` in `@seed-design/headless-core`. In React, uncontrolled `onValuesChange` is now called synchronously inside the event handler instead of in an effect after commit. In Lynx, items subscribe only to their own keyed `item` slot so toggling one item no longer re-renders sibling items or `AccordionRoot`.
