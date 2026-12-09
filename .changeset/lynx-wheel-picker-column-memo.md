---
"@seed-design/lynx-react": patch
---

WheelPicker에서 한 컬럼의 값이 바뀌면 그 컬럼에서 선택 상태가 바뀐 항목만 다시 렌더링합니다. `WheelPicker.Column`은 props가 같으면 다시 렌더링하지 않으므로 `onValueChange`·`renderLabel`처럼 함수 prop은 `useCallback` 등으로 안정된 함수를 전달하는 것을 권장합니다. `renderLabel`이 바뀌면 모든 항목을 새 내용으로 다시 렌더링합니다.
