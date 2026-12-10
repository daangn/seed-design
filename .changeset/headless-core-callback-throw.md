---
"@seed-design/headless-core": patch
"@seed-design/react-accordion": patch
"@seed-design/react-checkbox": patch
"@seed-design/react-collapsible": patch
"@seed-design/react-drawer": patch
"@seed-design/react-menu": patch
"@seed-design/react-pagination": patch
"@seed-design/react-popover": patch
"@seed-design/react-quantity-picker": patch
"@seed-design/react-radio-group": patch
"@seed-design/react-segmented-control": patch
"@seed-design/react-select": patch
"@seed-design/react-switch": patch
"@seed-design/react-time-picker": patch
"@seed-design/react-toggle": patch
"@seed-design/lynx-react-accordion": patch
"@seed-design/lynx-react-bottom-sheet": patch
"@seed-design/lynx-react-checkbox": patch
"@seed-design/lynx-react-collapsible": patch
"@seed-design/lynx-react-menu": patch
"@seed-design/lynx-react-popover": patch
"@seed-design/lynx-react-quantity-picker": patch
"@seed-design/lynx-react-radio-group": patch
"@seed-design/lynx-react-segmented-control": patch
"@seed-design/lynx-react-select": patch
"@seed-design/lynx-react-switch": patch
"@seed-design/lynx-react-time-picker": patch
"@seed-design/lynx-react-toggle": patch
---

uncontrolled 상태에서 `onOpenChange`·`onValueChange`·`onCheckedChange` 같은 변경 콜백이 예외를 던지면 그 변경을 취소합니다. 상태는 콜백이 불리기 전 값으로 돌아가고, 콜백 안에서 바꾼 값도 함께 취소되며, 예외는 그대로 전파됩니다. 이전에는 새 값이 남아서 Lynx BottomSheet처럼 콜백 뒤에 갱신하는 엔진과 상태가 어긋났고, 같은 값으로 다시 바꿀 때 콜백이 불리지 않았습니다. controlled 상태에서도 예외를 던진 변경 값은 다음 microtask를 기다리지 않고 바로 버립니다.
