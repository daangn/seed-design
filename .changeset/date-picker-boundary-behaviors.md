---
"@seed-design/react-date-picker": patch
"@seed-design/react": patch
---

`DatePicker`의 경계 동작 다섯 가지를 Lynx `DatePicker`와 같게 고칩니다.

- Two Weeks에서 Wheel로 월을 고르고 닫으면 제목이 고른 월을 보여 줍니다. 1일이 주 후반에 있는 달을 고르면 이전 달이 제목에 나오던 문제를 고칩니다.
- Wheel을 연 동안 `actions.navigateToDate`로 이동한 뒤 Wheel 값을 바꾸지 않고 닫으면 이동한 위치를 유지합니다. 전에는 Wheel을 연 시점의 월로 되돌아갔습니다.
- Week·Two Weeks에서 `onViewDateChange`로 받은 범위 첫 주의 시작일을 `viewDate`로 다시 넘겨도 오류가 나지 않습니다. 그 주가 `monthRange`와 겹치면 시작일이 범위 밖이어도 받습니다.
- `viewDate`를 제어하지 않을 때 `weekStartsOn`이나 `visibleRange`가 바뀌면 표시 기준 날짜를 새 기준으로 다시 맞춥니다. 그리드, 제목, 이전·다음 버튼이 같은 주를 기준으로 동작합니다.
- `yearRange`가 9999년까지일 때 9999년 12월을 표시하거나 그 달에 `excludeDates` 범위 제약을 적용해도 멈추지 않습니다. 9999-12-31 뒤의 칸은 비워 둡니다.
