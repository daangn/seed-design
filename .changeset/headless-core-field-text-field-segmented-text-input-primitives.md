---
"@seed-design/headless-core": patch
---

Add internal `fieldPrimitive`, `textFieldPrimitive`, `segmentedTextInputPrimitive`, `resolveGraphemes`, and `cacheGraphemes`. TextField and SegmentedTextInput take the flags already merged with the enclosing Field, keep their own focus apart from the Field, and TextField counts graphemes through an injected splitter. SegmentedTextInput treats a missing segment as `""`, so an update that only pads with empty segments does not report a change.
