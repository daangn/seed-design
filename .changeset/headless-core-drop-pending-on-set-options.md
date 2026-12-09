---
"@seed-design/headless-core": patch
---

Drop controlled pending overlay in `setOptions` so a parent render with a rejected controlled value reads the controlled prop directly without an extra render.
