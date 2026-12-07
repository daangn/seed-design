---
"@seed-design/lynx-react-scale-feedback": patch
---

Scale Feedback target의 `transform-origin`을 `layoutchange`에서 설정하지 않고 `scaleFeedbackTargetProps.style`로 선언합니다. Android에서 같은 화면의 여러 줄 `textarea`가 첫 렌더링 때 `min-height`에 머물러 텍스트가 잘리고 아래 요소가 겹치던 문제를 우회합니다.
