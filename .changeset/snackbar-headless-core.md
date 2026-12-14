---
"@seed-design/react-snackbar": patch
---

Internal change: Snackbar queue, phase, and timers now come from `createSnackbarPrimitive` in `@seed-design/headless-core` through `@seed-design/react-create-parts`. The `queue` returned by `useSnackbarContext` is now typed as a readonly array.
