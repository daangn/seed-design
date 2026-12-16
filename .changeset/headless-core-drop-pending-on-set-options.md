---
"@seed-design/headless-core": patch
---

Resolve the controlled pending overlay only against the current options, and drop it in `setOptions`, so a parent render with a rejected controlled value reads the controlled prop directly, without committing the rejected value or an extra render.
