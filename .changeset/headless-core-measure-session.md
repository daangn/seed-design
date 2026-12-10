---
"@seed-design/headless-core": patch
"@seed-design/lynx-react-create-parts": patch
"@seed-design/lynx-react-popover": patch
"@seed-design/lynx-react-menu": patch
"@seed-design/lynx-react-select": patch
---

Internal change: Add `createMeasureSession` to `@seed-design/headless-core` and `scheduleFrame` to `@seed-design/lynx-react-create-parts`. Lynx Popover, Menu, and Select now discard stale position and size measurements through this session instead of their own version counters. Positioning behavior is unchanged.
