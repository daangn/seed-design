---
"@seed-design/lynx-react-file-upload": minor
"@seed-design/lynx-react": minor
---

첨부 항목 하나의 상태가 바뀌면 그 항목만 다시 렌더링합니다. `useFileUpload`가 Root 상태와 동작을 담은 `dependencies`를 반환하고, 하위 요소는 `useFileUploadDependencies`로 읽습니다. 항목·Trigger·삭제 버튼과 `AttachmentInput`의 Trigger·Item 파트가 첨부 목록 대신 `dependencies`를 읽으므로, 업로드 상태가 바뀌어도 항목 수만큼 렌더링과 commit이 늘지 않습니다. 목록의 항목 컴포넌트를 `memo`로 감싸고 `fileEntry`와 `dependencies`를 props로 넘기면 상태가 바뀐 항목만 렌더링됩니다. `useFileUploadContext`·`useAttachmentInputContext`는 계속 `acceptedFileEntries`를 반환합니다.
