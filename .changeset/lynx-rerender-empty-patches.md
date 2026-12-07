---
"@seed-design/lynx-react": patch
"@seed-design/lynx-react-sortable": patch
---

같은 props로 다시 렌더링할 때 Main Thread에 불필요한 patch를 보내지 않습니다.

- `Field.CharacterCount`, `AttachmentInput.TriggerItemCount`, `AttachmentDisplay`의 항목 수, 숫자 label을 받은 `Slider.Marker`가 값이 0일 때 렌더링마다 같은 텍스트를 다시 보내던 문제를 고칩니다.
- `Sortable.Root`의 항목 key가 그대로면 `getItemKey`를 인라인 함수로 넘기거나 `items` 배열을 새로 만들어도 드래그 handler를 다시 보내지 않습니다.
