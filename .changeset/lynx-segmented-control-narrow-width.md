---
"@seed-design/lynx-css": minor
"@seed-design/lynx-react": patch
---

Lynx SegmentedControl이 좁은 자리에서 항목과 선택 표시가 컨트롤 밖으로 넘치던 문제를 고쳤습니다.

- 공간이 충분하면 항목은 최소 폭(86px)을 지키고, 부족하면 모두 같은 폭으로 줄어듭니다.
- 최소 폭을 새 `itemMinWidth` slot이 가지므로 `@seed-design/lynx-css`와 `@seed-design/lynx-react`를 함께 업데이트해야 합니다.
