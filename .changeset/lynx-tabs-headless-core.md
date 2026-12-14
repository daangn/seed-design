---
"@seed-design/lynx-react-tabs": patch
---

Internal change: Lynx Tabs selected value now comes from `tabsPrimitive` in `@seed-design/headless-core`, Trigger and Content read it through the primitive's `trigger` and `content` slots, and the pager skips the contents of disabled triggers through the same `tabsContentValues` rule as React. Render and commit counts are unchanged.
