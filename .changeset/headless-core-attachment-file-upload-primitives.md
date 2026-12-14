---
"@seed-design/headless-core": patch
---

Add internal `attachmentDisplayPrimitive` and `fileUploadPrimitive` with their factories over the platform's entry and file types, and the pure file checks `validateFiles`, `matchesAccept`, and `getFileAcceptType`. Both primitives share one rule set. The max entry count is clamped to at least 1, and at 1 an add replaces the held entry. The trigger is disabled while `disabled`, `readOnly`, or full. `disabled` blocks adding and reordering, `readOnly` also blocks removing and clearing, and status updates are never blocked. A status update replaces the status fields, so `progress` does not outlive `"uploading"`, and keeps the entry's other fields. An operation that changes nothing, such as removing an unknown id, reports no change. Accept patterns match MIME types and extensions ignoring case, and empty patterns are ignored.
