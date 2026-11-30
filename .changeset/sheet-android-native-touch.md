---
"@seed-design/lynx-react-bottom-sheet": patch
"@seed-design/lynx-react": patch
---

Android에서 Bottom Sheet를 끄는 동안 시트 아래의 `scroll-view`·`list`가 함께 스크롤되던 문제를 고칩니다. 시트가 플랫폼 터치를 소비하도록 `native-interaction-enabled`를 켭니다(iOS는 기본값이 켜져 있습니다).
