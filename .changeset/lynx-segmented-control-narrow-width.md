---
"@seed-design/lynx-css": minor
"@seed-design/lynx-react": patch
---

Lynx SegmentedControl이 항목 최소 폭(86px × 항목 수)보다 좁은 자리에 놓이면 항목과 선택 표시가 컨트롤 밖으로 넘치던 문제를 고쳤습니다. 이제 공간이 충분하면 항목은 최소 폭을 지키고, 부족하면 모든 항목이 같은 폭으로 줄어 컨트롤 안에 들어갑니다.

최소 폭을 항목 안의 새 `itemMinWidth` slot이 갖도록 바뀌어, `@seed-design/lynx-css`와 `@seed-design/lynx-react`를 함께 업데이트해야 합니다.
