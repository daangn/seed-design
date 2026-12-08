---
"@seed-design/lynx-react-tabs": patch
"@seed-design/lynx-react": patch
---

`Tabs`가 마운트된 채 숨겨진 화면에 있을 때 목록이 숨겨진 동안 trigger가 보고한 폭 0으로 마지막 측정 폭을 덮어쓰지 않습니다. 화면이 다시 보일 때 Indicator가 잠깐 사라지거나 목록이 처음 위치에서 보였다가 선택한 탭으로 옮겨 가는 깜빡임이 없습니다.
