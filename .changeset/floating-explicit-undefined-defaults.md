---
"@seed-design/react-floating": patch
"@seed-design/react-popover": patch
"@seed-design/react-tooltip": patch
"@seed-design/react": patch
---

Popover, Help Bubble, Help Bubble Tooltip에 `flip`, `slide`, `strategy`, `overflowPadding`, `arrowPadding`을 `undefined`로 넘기면 기본값 대신 flip·slide를 끄거나 여백을 0으로 두던 문제를 수정합니다. 이제 `undefined`는 생략한 것과 같이 기본값(`flip`·`slide` 켜짐, `strategy` `"absolute"`, `overflowPadding` 8, `arrowPadding` 4)을 씁니다.
