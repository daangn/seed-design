---
"@seed-design/lynx-react": patch
"@seed-design/lynx-react-dialog": patch
"@seed-design/lynx-react-bottom-sheet": patch
---

`container`를 지정한 Dialog·Alert Dialog·Bottom Sheet·Menu Sheet를 Android 뒤로 가기로 닫은 뒤 다시 열 수 없던 문제를 고쳤습니다. 뒤로 가기는 native overlay를 직접 닫는데, 컴포넌트는 열린 상태로 남아 있었습니다.

이제 뒤로 가기로 overlay가 닫히면 컴포넌트도 닫히고 `onOpenChange(false)`가 호출됩니다. Backdrop의 `clickToClose`가 `false`여도(Alert Dialog 기본값) 닫힙니다. native가 overlay를 이미 닫았기 때문이며, React 버전에서 Escape 키로 닫히는 것과 같습니다. Bottom Sheet·Menu Sheet의 `onOpenChange` reason은 새 값 `"dismiss"`입니다. reason을 직접 나열한 타입(`"trigger" | "closeButton" | "interactOutside" | "drag"`)을 쓰고 있다면 `BottomSheetOpenChangeReason`이나 `MenuSheetOpenChangeReason`으로 바꾸세요. `forceMount`로 overlay를 남겨 두는 경우에는 다음에 열 때 보이도록 overlay를 새로 만듭니다.
