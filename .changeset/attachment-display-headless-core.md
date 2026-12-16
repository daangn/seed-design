---
"@seed-design/react-attachment-display": patch
"@seed-design/react": patch
---

AttachmentDisplay: `maxEntries` below 1 now counts as 1 on both platforms, as in Lynx FileUpload. The trigger stays enabled, `addEntries` replaces the entry, and `maxEntries` from `useAttachmentDisplayContext()` is `1`. Before, the trigger was always disabled and the count showed `/0`. `onEntriesChange` is no longer called when nothing changes, such as `removeEntry` or `updateEntryStatus` with an unknown id or `clearEntries` on an empty list. `updateEntryStatus` now keeps every field of the entry besides the status fields; before, it kept only `id` and `thumbnailUrl`. In controlled mode, calls in one tick, such as `addEntries` followed by `updateEntryStatus`, now build on each other instead of on the `entries` prop of the last render.

Internal change: React AttachmentDisplay entries now come from `attachmentDisplayPrimitive` in `@seed-design/headless-core`. Uncontrolled `onEntriesChange` is now called synchronously inside each call instead of in an effect after commit.
