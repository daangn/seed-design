---
"@seed-design/lynx-react-floating": patch
"@seed-design/lynx-react-menu": patch
"@seed-design/lynx-react-popover": patch
"@seed-design/lynx-react-select": patch
"@seed-design/lynx-react": patch
---

가로 모드처럼 좌우 safe area inset이 있는 기기에서 Bottom Sheet 안에 연 Menu·Select·Popover·Help Bubble이 inset만큼 안쪽으로 밀리던 문제를 고칩니다. 이미 safe area 안쪽에 그려진 레이어 안에서는 inset을 다시 빼지 않고 위치 경계를 계산합니다.
