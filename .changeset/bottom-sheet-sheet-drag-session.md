---
"@seed-design/lynx-react-bottom-sheet": patch
---

Internal change: Lynx `BottomSheet` drag math (direction decision, sheet offset and rubber band, dismiss line, fling projection and snap target on release) now comes from a sheet drag session of pure step functions inside the package. Behavior and public API are unchanged.
