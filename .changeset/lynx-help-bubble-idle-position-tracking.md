---
"@seed-design/lynx-react": minor
---

열린 `HelpBubble`이 화면이 멈춰 있어도 매 frame 위치를 다시 재던 문제를 고쳤습니다. 이제 위치가 더 바뀌지 않으면 측정을 멈추고, 열릴 때, 기준 요소·말풍선의 layout이나 Lynx view 크기가 바뀔 때, 페이지를 터치하거나 휠을 굴릴 때 다시 잽니다. `DatePicker.Wheel`이 Week·Two Weeks 레이아웃에서 여는 popover도 같습니다.

`scrollTo`, 자동으로 넘어가는 캐러셀, 애니메이션처럼 사용자 입력 없이 기준 요소가 움직이면 말풍선이 다음 터치나 휠 입력까지 따라가지 않습니다. 그런 화면에서는 `HelpBubble.Root`의 새 prop `positionTracking="always"`로 이전처럼 매 frame 측정하세요. 기본값은 `"auto"`입니다. Registry snippet의 `HelpBubbleTrigger`·`HelpBubbleAnchor`도 이 prop을 받습니다.
