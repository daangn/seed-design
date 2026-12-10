---
"@seed-design/react-slider": patch
"@seed-design/react": patch
---

Handle `pointercancel` and `lostpointercapture` in Slider so active/dragging states and pending drag start timers are cleared when a pointer interaction is canceled. Canceled drags end without calling `onValuesCommit`, matching Lynx Slider.
