---
"@seed-design/headless-core": patch
---

Internal change: add `DismissReason`, a single internal vocabulary for why an overlay closes, and `dismissGuard`, which judges closes per core reason through a policy. Overlay primitives accept and report only core reasons; each platform package maps its public reason values onto them. Public `onOpenChange` reason values are unchanged.
