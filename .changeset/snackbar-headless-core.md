---
"@seed-design/react-snackbar": patch
---

Snackbar queue, phase, and timers now come from `createSnackbarPrimitive` in `@seed-design/headless-core` through `@seed-design/react-create-parts`. The `queue` returned by `useSnackbarContext` is now typed as a readonly array.

- Queuing another snackbar no longer restarts the timeout of the visible snackbar, so it dismisses after its own `timeout`.
- Creating a snackbar while the current one exits no longer restarts its `removeDelay`, so `onClose` fires on time.
- A snackbar queued right after the previous one is removed no longer drops the snackbars already waiting in the queue.
