---
"@seed-design/react-pull-to-refresh": patch
---

Internal change: pull state and displacement now come from the pull session in `@seed-design/headless-core`, with the pull behavior unchanged. `onPtrPullStart` is now called once even when several moves arrive before a re-render.
