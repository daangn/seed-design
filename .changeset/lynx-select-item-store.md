---
"@seed-design/lynx-react-select": minor
---

선택 값이 바뀌면 선택 상태가 바뀐 Item만 다시 렌더링합니다. Item은 선택 값을 context 대신 `useSelect`가 반환하는 `valueStore`로 구독하므로, 항목 수가 늘어도 선택 한 번의 렌더링과 commit 수가 늘지 않습니다. `useSelectContext`와 `useSelectItemsContext`는 계속 `value`를 반환합니다.
