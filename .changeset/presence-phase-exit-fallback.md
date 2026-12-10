---
"@seed-design/headless-core": patch
"@seed-design/lynx-react-create-parts": patch
"@seed-design/lynx-react-popover": patch
---

Internal change: `createPresence` in `@seed-design/headless-core` now tracks the `entering`, `entered`, `leaving`, and `left` phases, settles them per open epoch with `settle`, and schedules the exit fallback through an injected scheduler. Lynx Popover now unmounts through this presence instead of its own exit timer. Rendering and timing are unchanged.
