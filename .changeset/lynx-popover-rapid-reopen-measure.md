---
"@seed-design/lynx-react": patch
"@seed-design/lynx-react-popover": patch
---

닫힘 전환 중에 Popover(HelpBubble)를 빠르게 다시 열면 열린 상태인데 위치가 정해지지 않아 콘텐츠가 보이지 않던 문제를 고쳤습니다. 콘텐츠 크기 측정이 진행 중일 때 다시 렌더링되면 그 결과가 버려지고 다시 측정하지 않았습니다. 이제 크기가 정해질 때까지 frame마다 다시 측정합니다.
