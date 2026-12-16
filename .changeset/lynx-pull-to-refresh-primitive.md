---
"@seed-design/lynx-react-pull-to-refresh": patch
---

Internal change: the pull state now comes from `pullToRefreshPrimitive` in `@seed-design/headless-core` through `@seed-design/lynx-react-create-parts`, and the indicator `value` is derived with `pullIndicatorValue`. Behavior and public API are unchanged.
