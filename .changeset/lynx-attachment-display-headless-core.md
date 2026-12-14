---
"@seed-design/lynx-react-attachment-display": minor
"@seed-design/lynx-react": minor
---

AttachmentDisplay: `maxEntries` below 1 now counts as 1 on both platforms, as in Lynx FileUpload. The trigger stays enabled, `addEntries` replaces the entry, and `maxEntries` from `useAttachmentDisplayContext()` is `1`. Before, the trigger was always disabled and the count showed `/0`. `onEntriesChange` is no longer called when nothing changes, such as `removeEntry` or `updateEntryStatus` with an unknown id or `clearEntries` on an empty list. `updateEntryStatus` now keeps every field of the entry besides the status fields; before, it kept only `id`, `thumbnailUrl`, `name`, `type`, and `size`. In controlled mode, a change the parent does not apply no longer carries into later calls: once the tick ends, the next call builds on the `entries` prop. Before, later calls built on the unapplied list until the Root rendered again.

Internal change: Lynx AttachmentDisplay entries now come from `attachmentDisplayPrimitive` in `@seed-design/headless-core`. Render and commit counts are unchanged.
