---
"@seed-design/react-floating": patch
"@seed-design/react-popover": patch
"@seed-design/react-tooltip": patch
"@seed-design/react-menu": patch
"@seed-design/react-navigation-menu": patch
"@seed-design/react-select": patch
"@seed-design/react": patch
---

Popover, Help Bubble, Help Bubble Tooltip, Menu, Navigation Menu, Select가 mount된 뒤 바뀐 `overflowPadding`을 위치에 반영하지 않고, Popover, Help Bubble, Help Bubble Tooltip이 바뀐 `flip` 배열을 반영하지 않던 문제를 수정합니다.
