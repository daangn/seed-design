---
"@seed-design/react-pull-to-refresh": patch
"@seed-design/react": patch
---

PullToRefresh now resists a pull past `threshold` as Lynx PullToRefresh does. The displacement grows by less and less beyond `threshold` instead of following the finger, which changes `--ptr-displacement` and the `displacement` that `onPtrPullMove` and `onPtrPullEnd` receive. With `threshold={100}` and `displacementMultiplier={1}`, a 500px pull now displaces about 169px instead of 500px. Reaching `ready` and `displacementRatio` are unchanged.
