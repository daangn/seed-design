---
"@seed-design/headless-core": patch
---

Add internal `sheetPrimitive` and `createSheetPrimitive`. A sheet keeps its open state, active snap index, and presence phase, and judges closes per reason through `sheetDismissPolicy`.
