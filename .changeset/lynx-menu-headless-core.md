---
"@seed-design/lynx-react-menu": patch
"@seed-design/lynx-react": patch
---

Internal change: Lynx Menu open state, the open guard for `disabled`, and the mount kept during the exit transition now come from `menuPrimitive` and `createPresence` in `@seed-design/headless-core`. `MenuTrigger` no longer re-renders on touch start and end, and a controlled `open` change renders `MenuRoot` one time fewer.
