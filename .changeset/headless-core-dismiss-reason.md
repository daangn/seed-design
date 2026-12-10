---
"@seed-design/headless-core": patch
---

Internal change: add `DismissReason`, a single internal vocabulary for why an overlay closes, and make `dismissGuard` judge closes per reason through a table that maps each component's public reasons onto it. `popoverPrimitive` now uses this table. Public `onOpenChange` reason values are unchanged.
