---
"@seed-design/lynx-react-menu": patch
"@seed-design/lynx-react-select": patch
"@seed-design/lynx-react": patch
---

Android에서 Menu·Select를 연 채 화면을 끌면 뒤의 `scroll-view`·`list`가 함께 스크롤되던 문제를 고칩니다. 레이어가 플랫폼 터치를 소비하도록 `native-interaction-enabled`를 켭니다(iOS는 기본값이 켜져 있습니다). 메뉴·목록 안의 스크롤은 그대로 동작합니다.
