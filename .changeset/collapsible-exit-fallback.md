---
"@seed-design/react-collapsible": patch
"@seed-design/react": patch
---

Fix closed Collapsible content staying in the accessibility tree and tab order. Before, the content got `hidden` only after its `height` transition ended, so it was never hidden when the style had no height transition or the `transitionend` event was lost. Now the content is hidden right after closing when its computed `height` transition is 0, and otherwise 50ms after the computed transition time if no `transitionend` arrives. Accordion, SelectBox, and other components built on Collapsible get the same fix.
