---
"@seed-design/headless-core": patch
"@seed-design/lynx-react-bottom-sheet": patch
---

Internal change: Lynx `BottomSheet` drag math (direction decision, sheet offset and rubber band, dismiss line, fling projection and snap target on release) now comes from the sheet drag session in `@seed-design/headless-core`. Behavior and public API are unchanged.
