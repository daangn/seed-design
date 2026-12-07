---
"@seed-design/lynx-react-segmented-text-input": minor
---

입력 Segment 하나의 값이 바뀌면 그 Segment만 다시 렌더링합니다. Segment는 자기 값을 context 대신 `useSegmentedTextInput`이 반환하는 `valuesStore`로 구독하므로, Segment 수가 늘어도 입력 한 번의 렌더링과 commit 수가 늘지 않습니다. `useSegmentedTextInputContext`는 계속 `values`와 `focused`를 반환합니다.
