---
"@seed-design/lynx-react-tabs": patch
"@seed-design/lynx-react": patch
---

Android에서 Lynx `Tabs`·`ChipTabs`가 처음 표시될 때 선택한 탭으로 스크롤하지 못하고 처음 위치에 남던 문제를 수정합니다. native scroll-view가 내용 크기를 알기 전에 호출한 스크롤이 무시되면, 뒤이어 오는 `contentsizechanged`에서 현재 위치가 목표와 다를 때 같은 위치로 다시 스크롤합니다.
