---
"@seed-design/react-accordion": patch
"@seed-design/lynx-react-accordion": patch
---

Internal change: Accordion state now comes from `accordionPrimitive` in `@seed-design/headless-core`. In React, uncontrolled `onValuesChange` is now called synchronously inside the event handler instead of in an effect after commit. In Lynx, items under an uncontrolled `AccordionRoot` subscribe only to their own keyed `item` slot, avoiding unnecessary re-renders of unaffected sibling items and `AccordionRoot`.
