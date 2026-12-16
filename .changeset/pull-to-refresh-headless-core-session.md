---
"@seed-design/headless-core": patch
"@seed-design/lynx-react-pull-to-refresh": patch
---

Internal change: Lynx `PullToRefresh` gesture math (direction decision, scroll boundary, displacement and rubber band, indicator offset, return animation) now comes from the pull session in `@seed-design/headless-core`. Behavior and public API are unchanged.
