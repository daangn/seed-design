---
"@seed-design/lynx-react": minor
"@seed-design/lynx-react-scale-feedback": minor
---

`SeedProvider`에 `scaleFeedbackDelay` prop을 추가합니다. 지정한 시간(ms)만큼 누른 뒤에 하위 트리의 Scale Feedback을 시작하고, 그 전에 손을 떼거나 10px 넘게 움직이면 축소하지 않습니다. 축소가 시작된 뒤 10px 넘게 움직이면 `scale(1)`로 돌아갑니다.

- 스크롤 목록처럼 스크롤을 시작하려고 항목을 짚는 영역을 감쌀 때 사용합니다. 권장 값은 `150`입니다.
- 생략하면 바깥 `SeedProvider`의 값을 이어받고, 값이 없거나 `0`이면 기존과 같이 즉시 시작합니다.
- CSS `:active`로 칠하는 눌림 색은 늦추지 않습니다.
