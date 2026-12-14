---
"@seed-design/headless-core": patch
---

Add internal `dialogPrimitive`. A dialog keeps its open state and judges closes per reason: `closeOnEscape` (default `true`) gates `escape` closes, and `closeOnInteractOutside` (default `true`) gates `outside-press` closes. Trigger, close button, cascade, and reason-less closes always pass, so an alert dialog sets `closeOnInteractOutside: false`.
