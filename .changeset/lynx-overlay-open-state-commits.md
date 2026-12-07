---
"@seed-design/lynx-react": patch
"@seed-design/lynx-react-menu": patch
"@seed-design/lynx-react-popover": patch
"@seed-design/lynx-react-bottom-sheet": patch
---

`Menu`, `HelpBubble`, `BottomSheet`을 열고 닫거나 항목을 선택할 때 열림 상태를 쓰지 않는 부품이 다시 렌더링되지 않도록 합니다.

- `Menu.Item`은 열림·위치가 바뀌어도 다시 렌더링되지 않습니다. 메뉴를 열고 닫을 때 항목 수만큼 생기던 commit이 사라집니다.
- `HelpBubble`의 화살표와 닫기 버튼은 열고 닫을 때 다시 렌더링되지 않습니다.
- `BottomSheet`의 backdrop과 레이어는 `show`가 바뀌어도 mount 상태가 그대로면 다시 렌더링되지 않습니다.
- uncontrolled `Menu`·`Popover`는 열림과 mount를 한 번의 렌더링에 반영합니다. controlled이면 부모가 `open`을 바꾼 렌더링에서 바로 mount합니다.
