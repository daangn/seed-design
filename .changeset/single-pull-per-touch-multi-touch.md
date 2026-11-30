---
"@seed-design/lynx-react-pull-to-refresh": patch
"@seed-design/lynx-react": patch
---

Lynx `PullToRefresh`를 iOS에서 한 번 당겼는데 `onPtrPullStart`·`onPtrPullEnd`가 두 번씩 호출되던 문제를 수정합니다. `enableMultiTouch`를 켜면 touchstart 이벤트가 native 제스처 시작보다 늦게 오는데, 이때도 터치 도중 다시 시작한 native 제스처를 같은 터치로 보고 당김을 새로 시작하지 않습니다.
