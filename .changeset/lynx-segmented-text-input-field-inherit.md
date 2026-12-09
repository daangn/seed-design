---
"@seed-design/lynx-react-segmented-text-input": patch
---

`FieldRoot`가 `disabled`·`readOnly`일 때 `SegmentedTextInput.Root`에 `disabled={false}`·`readOnly={false}`를 주면 Field 상태가 풀리던 문제를 수정합니다. 이제 Field가 `disabled`·`readOnly`이면 control의 `disabled={false}`·`readOnly={false}`로 풀 수 없도록 React와 동작을 맞춥니다.
