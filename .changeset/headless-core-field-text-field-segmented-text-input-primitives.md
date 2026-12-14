---
"@seed-design/headless-core": patch
---

Add internal `fieldPrimitive`, `textFieldPrimitive`, `segmentedTextInputPrimitive`, `resolveGraphemes`, and `cacheGraphemes`. TextField and SegmentedTextInput merge the enclosing Field with `inheritField`, keep their own focus apart from the Field, and count graphemes through an injected splitter. SegmentedTextInput treats a missing segment as `""`, so an update that only pads with empty segments does not report a change.
