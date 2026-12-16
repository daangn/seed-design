---
"@seed-design/react-pull-to-refresh": patch
"@seed-design/react": patch
---

PullToRefresh now resists a pull past `threshold` as Lynx PullToRefresh does. The displacement grows by less and less beyond `threshold` instead of following the finger, which changes `--ptr-displacement` and the `displacement` that `onPtrPullMove` and `onPtrPullEnd` receive. With `threshold={100}` and `displacementMultiplier={1}`, a 500px pull now displaces about 169px instead of 500px. Reaching `ready` and `displacementRatio` are unchanged.

Turning `disabled` on during a pull now cancels the contact as well as the pull, as in Lynx PullToRefresh. After `disabled` turns back off, the same contact no longer pulls again; the next touch does.

Internal change: the pull state now comes from `pullToRefreshPrimitive` in `@seed-design/headless-core` through `@seed-design/react-create-parts`, and the `data-ptr-*` attributes and the indicator `value` are derived from it.
