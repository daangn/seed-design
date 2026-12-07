---
"@seed-design/lynx-react-loop-scroll": patch
---

선택 항목이 바뀌거나 사용자 조작이 정착하면 선택·스크린 리더 노출 상태가 바뀐 Track 항목만 다시 렌더링합니다. `LoopScroll.Track`의 `children` 함수가 바뀌면 모든 항목을 다시 렌더링하므로 안정된 함수를 전달하는 것을 권장합니다.
