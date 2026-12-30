---
"@seed-design/lynx-react-keyboard-avoiding-scroll-view": patch
"@seed-design/lynx-react": patch
---

iOS에서 `KeyboardAvoidingScrollView.Footer`가 접히는 기기를 펼치거나 화면을 회전한 뒤에도 키보드 바로 위에 붙습니다. 키보드 위치를 실행 중에 바뀌지 않는 `SystemInfo` 화면 크기로 계산해, 펼친 iPhone Duo에서 Footer가 키보드보다 한참 위에 뜨거나 가로 화면에서 키보드에 일부 가려지던 문제를 고칩니다. Lynx view가 `SystemInfo` 화면 밖으로 나가면 Lynx view가 닿은 화면 아래쪽을 기준으로 삼습니다.
