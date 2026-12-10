---
"@seed-design/headless-core": patch
"@seed-design/react-use-primitive": patch
"@seed-design/react-accordion": patch
"@seed-design/react-checkbox": patch
"@seed-design/react-pagination": patch
"@seed-design/react-popover": patch
"@seed-design/react-quantity-picker": patch
"@seed-design/react-radio-group": patch
"@seed-design/react-segmented-control": patch
"@seed-design/react-switch": patch
"@seed-design/react-time-picker": patch
"@seed-design/react-toggle": patch
"@seed-design/lynx-react-accordion": patch
"@seed-design/lynx-react-checkbox": patch
"@seed-design/lynx-react-popover": patch
"@seed-design/lynx-react-quantity-picker": patch
"@seed-design/lynx-react-radio-group": patch
"@seed-design/lynx-react-segmented-control": patch
"@seed-design/lynx-react-switch": patch
"@seed-design/lynx-react-time-picker": patch
"@seed-design/lynx-react-toggle": patch
---

uncontrolled 상태에서 `onValueChange`·`onCheckedChange` 같은 변경 콜백 안에서 값을 다시 바꾸면 그 값이 유지됩니다. 이전에는 콜백이 끝난 뒤 처음 값으로 덮어써졌습니다. 콜백이 불릴 때 상태는 이미 새 값입니다.

React에서는 부모가 controlled 값을 바꾼 commit 안의 자식 layout effect에서 함수형 setter(`setValue((prev) => ...)`, `setChecked((prev) => ...)`)를 불러도 `prev`가 새 controlled 값입니다.
