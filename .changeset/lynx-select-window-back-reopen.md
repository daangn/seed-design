---
"@seed-design/lynx-react": patch
"@seed-design/lynx-react-select": patch
---

`container`를 지정한 Select를 Android 뒤로 가기로 닫은 뒤 다시 열면 Trigger만 열린 상태가 되고 목록이 보이지 않던 문제를 고쳤습니다. 뒤로 가기는 native overlay를 직접 닫고, 같은 overlay는 다시 보이게 해도 나타나지 않습니다. 그래서 뒤로 가기로 닫히면 exit transition 없이 바로 닫고, 다음에 열 때는 overlay를 새로 만듭니다.
