---
"@seed-design/lynx-react-popover": minor
---

열린 Popover가 화면이 멈춰 있어도 매 frame 위치를 다시 재던 문제를 고쳤습니다. 측정마다 기준 요소·root·레이어의 native rect 조회와 위치 계산을 반복해, 열려 있는 동안 background thread의 할당과 GC가 계속 쌓였습니다.

- 위치가 3 frame 연속 같으면 측정 간격을 2·4·8…64 frame으로 벌리고, 그 뒤에는 frame을 요청하지 않습니다. 마지막으로 위치가 바뀐 뒤 9번 더 재고 멈춥니다.
- 열릴 때, Anchor·Trigger·Content의 layout이 바뀔 때, Lynx view 크기가 바뀔 때(`onWindowResize`), 페이지를 터치하거나 휠을 굴릴 때, `requestPositionUpdate()`를 호출할 때 다음 frame부터 다시 잽니다.
- Lynx는 `scroll` 이벤트를 그 이벤트를 bind한 요소에만 보내므로 조상의 스크롤을 직접 알 수 없습니다. 그래서 `Popover.Content`가 `global-bindtouchstart`·`global-bindtouchmove`·`global-bindtouchend`·`global-bindtouchcancel`·`global-bindwheel`로 페이지의 터치와 휠을 받아 다시 잽니다. `Popover.Content`에 같은 prop을 넘기면 함께 실행합니다.
- `scrollTo`, 자동으로 넘어가는 캐러셀, 애니메이션처럼 사용자 입력 없이 기준 요소가 움직이면 다음 터치나 휠 입력까지 따라가지 않습니다. 움직인 뒤 `requestPositionUpdate()`를 호출하거나, `Popover.Root`와 `usePopover`의 새 옵션 `positionTracking="always"`로 이전처럼 매 frame 측정하세요. 기본값은 `"auto"`입니다.
- `usePopover`가 `positionTracking`과, `requestPositionUpdate()` 호출을 구독하는 `subscribePositionUpdate`를 반환합니다.
