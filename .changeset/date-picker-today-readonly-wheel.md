---
"@seed-design/react-date-picker": patch
"@seed-design/react": patch
---

`DatePicker`의 오늘 날짜와 `readOnly` 동작을 고칩니다.

- `today`가 `yearRange` 밖이어도 오류 없이 렌더링합니다. 처음 보여 주는 달은 `yearRange` 안으로 맞춥니다.
- `readOnly`에서도 연·월 Wheel을 돌려 달력을 이동할 수 있습니다. `DatePicker.Wheel`이 넘기는 `rootProps.readOnly`는 항상 `false`입니다.
