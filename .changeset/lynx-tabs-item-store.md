---
"@seed-design/lynx-react-tabs": minor
---

선택 값이 바뀌면 이전·새 선택 Trigger와 Content만 다시 렌더링합니다. Trigger와 Content는 선택 값을 context 대신 `useTabs`가 반환하는 `valueStore`·`visualValueStore`로 구독하므로, 탭 수가 늘어도 선택 한 번의 렌더링과 commit 수가 늘지 않습니다. Content는 trigger 측정값이 바뀔 때도 다시 렌더링하지 않습니다. `useTabsContext`는 계속 `value`와 `visualValue`를 반환합니다.
