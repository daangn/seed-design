---
"@seed-design/react-tabs": patch
"@seed-design/react": patch
---

`swipeable`이 `false`인 캐러셀이 탭 추가나 콘텐츠 높이 변화로 다시 초기화된 뒤에도 스와이프로 탭이 넘어가지 않습니다. `swipeable`이 `true`일 때 `onSwipeStart`와 `onSwipeEnd`가 한 번의 스와이프에 두 번씩 호출되던 문제도 함께 고칩니다.
