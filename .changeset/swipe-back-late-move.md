---
"@seed-design/stackflow": patch
---

`transitionStyle`이 `slideFromRightIOS`인 AppScreen(`theme="cupertino"`의 기본값)에서 edge 영역을 짧게 스치면 AppBar 배경이 오른쪽으로 밀린 채 남아, 그 틈으로 본문이 비치던 문제를 수정합니다. 이 상태는 다음 스와이프를 시작할 때까지 유지됐습니다.

손을 뗀 뒤에 처리되던 터치 이동을 버립니다. 그래서 `onSwipeBackMove`가 `onSwipeBackEnd` 뒤에 호출되지 않습니다. edge 영역에 손가락이 여럿 닿았을 때는 하나라도 떼면 남은 손가락의 이동이 스와이프에 반영되지 않습니다.
