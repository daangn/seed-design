---
"@seed-design/headless-core": patch
---

Internal change: module-level primitives are now marked side-effect free, so bundlers drop the primitives a consumer does not use when it imports from the package root. Behavior is unchanged.
