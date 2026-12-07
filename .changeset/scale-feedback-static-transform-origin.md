---
"@seed-design/lynx-react-scale-feedback": patch
"@seed-design/lynx-react": patch
---

Scale Feedback target의 `transform-origin`을 `layoutchange`에서 설정하지 않고 `scaleFeedbackTargetProps.style`로 선언합니다. Android에서 같은 화면의 여러 줄 `textarea`가 첫 렌더링 때 `min-height`에 머물러 텍스트가 잘리고 아래 요소가 겹치던 문제를 우회합니다.

`scaleFeedbackTargetProps`에 `style`이 추가되어, target에 `style` prop을 따로 전달하면 spread 순서에 따라 한쪽 `style` 객체가 다른 쪽을 대체합니다. target에 `style`을 함께 지정한다면 `mergeProps()`로 합치세요.
