---
"@seed-design/lynx-react-time-picker": patch
---

`useTimePicker`가 반환하는 컬럼의 `onValueChange`가 값이 바뀌어도 같은 함수를 유지합니다. 한 컬럼의 값이 바뀌어도 다른 컬럼은 다시 렌더링하지 않습니다.
