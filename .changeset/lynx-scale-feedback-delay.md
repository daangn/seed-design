---
"@seed-design/lynx-react": minor
"@seed-design/lynx-react-scale-feedback": minor
---

`SeedProvider`에 `scaleFeedbackDelay` prop을 추가합니다. iOS `delaysContentTouches`처럼, `scroll-view`나 `list` 안에 있는 Scale Feedback을 지정한 시간(ms)만큼 누른 뒤에 시작합니다. 스크롤 영역 밖의 Scale Feedback은 값이 있어도 즉시 시작합니다.

- 지연 시간 전에 손을 떼면 짧게 축소했다가 돌아옵니다.
- 지연 시간 전에 10px 넘게 움직이면 축소하지 않고, 축소가 시작된 뒤 10px 넘게 움직이면 `scale(1)`로 돌아갑니다.
- 앱 루트의 `SeedProvider`에 넘기면 됩니다. 권장 값은 `150`입니다.
- 생략하면 바깥 `SeedProvider`의 값을 이어받고, 값이 없거나 `0`이면 기존과 같이 즉시 시작합니다.
- CSS `:active`로 칠하는 눌림 색은 늦추지 않습니다.
