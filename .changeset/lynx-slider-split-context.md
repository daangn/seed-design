---
"@seed-design/lynx-react": patch
---

`Slider`의 상태가 바뀔 때 그 값을 쓰지 않는 부품을 다시 렌더링하지 않습니다.

- 드래그를 시작하거나 끝낼 때 `Slider.Tick`, `Slider.Markers`, `Slider.Marker`를 다시 렌더링하지 않습니다.
- 크기 측정 결과만 바뀔 때 `Slider.Range`, `Slider.Thumb`, `Slider.ValueIndicatorArrow`, `Slider.ValueIndicatorArrowTip`을 다시 렌더링하지 않습니다.
- 드래그 중 값이 바뀌어도 `Slider.ValueIndicatorArrow`, `Slider.ValueIndicatorArrowTip`은 다시 렌더링하지 않습니다.
