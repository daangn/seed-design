---
"@seed-design/lynx-react-bottom-sheet": minor
"@seed-design/lynx-react": minor
---

Bottom Sheet에 snap·드래그·스크롤 제어 옵션을 추가합니다.

- `onActiveSnapChange`는 시트가 snap point로 움직이기 시작할 때 목표 index와 높이를 알립니다. 애니메이션이 끝나면 `onSnapChange`가 이어서 호출됩니다.
- `fadeFromIndex`를 지정하면 그 snap point 높이 이상에서 Backdrop이 완전히 어둡고, 바로 아래 snap point 이하에서는 투명하며, 그 사이에서는 시트 위치에 비례해 바뀝니다.
- `flingEnabled`로 놓은 속도를 snap 판정에 쓸지 정하고, `resolveRelease`(main thread 함수)로 드래그를 놓았을 때 갈 snap point나 닫힘을 직접 정할 수 있습니다.
- `snapPoints`에 범위가 있는 fit(`{ fit: true, min, max }`)을 쓸 수 있습니다. 내용 높이를 `min`과 `max` 사이로 맞추며, 넘치는 내용은 Body에서 스크롤됩니다. 타입은 `BottomSheetSnapPoint`입니다.
- `useBottomSheetScrollHandoff`와 `useBottomSheetNoDrag`를 추가합니다. 시트 안의 `scroll-view`·`list`가 스크롤과 시트 드래그를 나눠 받고, 지정한 영역에서 시작한 제스처는 시트가 받지 않습니다. `BottomSheetBody`와 Menu Sheet의 목록도 이 훅으로 같은 판정을 합니다.
