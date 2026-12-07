---
"@seed-design/lynx-react-segmented-control": minor
---

선택 값이 바뀌면 이전·새 선택 Item만 다시 렌더링합니다. Item은 선택 값을 context 대신 `useSegmentedControl`이 반환하는 `valueStore`로 구독하므로, 항목 수가 늘어도 선택 한 번의 렌더링과 commit 수가 늘지 않습니다. `useSegmentedControlContext`는 계속 `value`를 반환합니다.
