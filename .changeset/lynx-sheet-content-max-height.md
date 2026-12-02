---
"@seed-design/lynx-react": minor
---

Lynx `BottomSheetContent`와 `MenuSheetContent`에 `maxHeight` prop을 추가합니다. 기본 최대 높이(화면 높이의 90%) 대신 `maxHeight="75%"`나 `maxHeight={300}`처럼 다른 값을 지정할 수 있고, 지정한 값도 상단 안전 영역을 넘지 않습니다. 백분율은 시트 레이어의 높이를 기준으로 합니다. Bottom Sheet에서는 시트 높이가 내용에 맞춰 정해질 때만 적용됩니다.
