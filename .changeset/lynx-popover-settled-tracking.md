---
"@seed-design/lynx-react": patch
"@seed-design/lynx-react-popover": patch
---

`Popover`와 `HelpBubble`이 열려 있는 동안 화면이 멈춰 있어도 매 frame 위치를 다시 측정하던 문제를 고칩니다. 위치가 연속으로 같게 측정되면 추적을 멈추고, 페이지를 터치하거나 기준 요소·콘텐츠의 layout이 바뀌거나 `requestPositionUpdate`를 호출하면 다시 추적합니다. 터치하는 동안과 터치가 끝난 뒤의 관성 스크롤은 계속 따라갑니다.

- 스크롤·터치 없이 기준 요소를 옮기는 애니메이션이나 프로그램 스크롤 뒤에는 `usePopoverContext().requestPositionUpdate()`를 호출하세요.
- `container` 없이 연 `Popover`·`HelpBubble`이 Lynx view가 화면 원점에서 시작하지 않는 host(내비게이션 바 아래에 Lynx view를 두는 화면, 창 안에 Lynx view를 그리는 데스크톱 host 등)에서 Lynx view의 위치만큼 어긋나거나 화면 밖에 그려지던 문제를 고칩니다.
