---
"@seed-design/headless-core": patch
"@seed-design/react-floating": patch
"@seed-design/lynx-react-popover": patch
---

Internal change: `normalizePositioning` in `@seed-design/headless-core` now also resolves `gutter` (0), `overflowPadding` (8) and `arrowPadding` (4), and React `usePositionedFloating` resolves `placement`, `flip`, `gutter`, `overflowPadding` and `arrowPadding` through it like Lynx Popover does.
