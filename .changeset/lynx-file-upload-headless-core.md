---
"@seed-design/lynx-react-file-upload": minor
"@seed-design/lynx-react": minor
---

FileUpload, AttachmentInput, and AttachmentField: with `maxFiles` of 1, an accepted file from `setFileEntries` now replaces the held entry, as the `maxFiles` description says and as in React. Before, it was rejected with `TOO_MANY_FILES`. The trigger still stays disabled while an entry is held. `acceptType` now recognizes the same image extensions as React, such as `.svg`, `.tiff`, and `.jxl`. `updateFileEntryStatus` now replaces the status fields, so `progress` no longer stays on an entry after `"uploading"`. `onAcceptedFileEntriesChange` is no longer called when nothing changes, such as `removeFileEntry` or `updateFileEntryStatus` with an unknown id or `clearFileEntries` on an empty list. Entry ids now start with `file-` instead of `attachment-`, as in React. An `accept` with no non-empty pattern, such as `[]`, `","`, or `" "`, now accepts every file, as an empty string does and as in React; before, it rejected every file with `INVALID_TYPE`. In controlled mode, a change the parent does not apply no longer carries into later calls: once the tick ends, the next call builds on the `acceptedFileEntries` prop. Before, later calls built on the unapplied list until the Root rendered again.

Internal change: Lynx FileUpload entries and validation now come from `fileUploadPrimitive` in `@seed-design/headless-core`. `dependencies.acceptedFileEntriesStore` now notifies subscribers when the list changes instead of after the Root commits. Render and commit counts are unchanged.
