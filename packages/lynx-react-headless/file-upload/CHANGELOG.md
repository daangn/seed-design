# @seed-design/lynx-react-file-upload

## 1.1.0

### Minor Changes

- 2c85259: 첨부 항목 하나의 상태가 바뀌면 그 항목만 다시 렌더링합니다. `useFileUpload`가 Root 상태와 동작을 담은 `dependencies`를 반환하고, 하위 요소는 `useFileUploadDependencies`로 읽습니다. 항목·Trigger·삭제 버튼과 `AttachmentInput`의 Trigger·Item 파트가 첨부 목록 대신 `dependencies`를 읽으므로, 업로드 상태가 바뀌어도 항목 수만큼 렌더링과 commit이 늘지 않습니다. 목록의 항목 컴포넌트를 `memo`로 감싸고 `fileEntry`와 `dependencies`를 props로 넘기면 상태가 바뀐 항목만 렌더링됩니다. `useFileUploadContext`·`useAttachmentInputContext`는 계속 `acceptedFileEntries`를 반환합니다.

### Patch Changes

- Updated dependencies [7264615]
  - @seed-design/lynx-react-use-controllable-state@1.1.0

## 1.0.2

### Patch Changes

- 6c1fa1f: Lynx 컴포넌트에서 같은 props와 측정값으로 반복하던 main-thread 전송과 하위 파트 렌더링을 줄입니다.
- Updated dependencies [6c1fa1f]
  - @seed-design/lynx-react-use-press-tap@1.0.2

## 1.0.1

### Patch Changes

- 4b1d559: `@lynx-js/react` peer dependency 하한을 `>=0.100.0`에서 `>=0.117.0`으로 올려 Lynx 패키지 전체와 맞춥니다.
- Updated dependencies [4b1d559]
  - @seed-design/lynx-react-use-controllable-state@1.0.1
  - @seed-design/lynx-react-use-press-tap@1.0.1

## 1.0.0

### Major Changes

- a684488: (BREAKING CHANGE: `@seed-design/lynx-react`, `@seed-design/lynx-css`, 직접 설치한 모든 `@seed-design/lynx-react-*` 패키지를 함께 `^1.0.0`으로 올리고 [SEED Lynx 1 업그레이드 가이드](https://seed-design.io/lynx/updates/upgrade/v1)에 따라 코드를 수정해야 합니다.)
  
  SEED Lynx 패키지를 `1.0.0`으로 출시하고, 이후 버전부터 semver에 따라 호환성을 안내합니다.
  
  - 기존 코드의 수정이 필요한 변경은 major 버전으로, 기존 사용법을 유지하는 기능 추가는 minor 버전으로, 오류 수정은 patch 버전으로 배포합니다.

### Minor Changes

- 318193f: SEED 스타일 없이 파일 첨부 UI를 조합할 수 있는 `@seed-design/lynx-react-file-upload`를 추가합니다.
  
  - `FileUpload.Root`·`Trigger`와 `useFileUpload`로 첨부 목록과 업로드 상태를 관리합니다.
  - `useFileUploadItem`의 결과를 `FileUploadItemProvider`로 전달해 `ItemName`·`ItemSize`·`ItemImage`·`ItemBackdrop`·`ItemRemoveButton`을 조합합니다.
  - `onSelectFiles`에 앱의 파일 선택 함수를 연결하고, `accept`·`minFileSize`·`maxFileSize`·`maxFiles`·`validate`로 첨부 조건을 지정할 수 있습니다.
  - 실제 업로드는 앱에서 `onFileAccept`로 시작하고, `updateFileEntryStatus`로 상태를 갱신합니다.

### Patch Changes

- Updated dependencies [d8228c3]
- Updated dependencies [bc976a5]
- Updated dependencies [a684488]
  - @seed-design/lynx-react-use-press-tap@1.0.0
  - @seed-design/lynx-react-use-controllable-state@1.0.0
