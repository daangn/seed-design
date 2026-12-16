---
"@seed-design/lynx-react-create-parts": patch
"@seed-design/lynx-react-collapsible": patch
"@seed-design/lynx-react-segmented-control": patch
"@seed-design/lynx-react-quantity-picker": patch
"@seed-design/lynx-react-popover": patch
"@seed-design/lynx-react-menu": patch
"@seed-design/lynx-react-select": patch
"@seed-design/lynx-react-bottom-sheet": patch
"@seed-design/lynx-react-file-upload": patch
"@seed-design/lynx-react": patch
---

Lynx headless components now always run the consumer tap handler before their own state change, the same order as React. The Lynx v1 upgrade guide and the Chip docs already document this order.

These parts used to change state first and now call the consumer handler first:

- `CollapsibleTrigger`
- `SegmentedControlItem`
- `QuantityPickerDecrementButton` and `QuantityPickerIncrementButton`
- `PopoverTrigger`
- `MenuTrigger`
- `SelectTrigger` and `SelectItem`
- `BottomSheetTrigger`, `BottomSheetCloseButton`, and the `onClick` of `BottomSheetBackdrop`
- `FileUploadTrigger` and `FileUploadItemRemoveButton`

Values captured from props or state at render time are the same in either order. A value read imperatively inside the handler, such as the open state from a ref or a root instance, is now the value before the change. For example, a `SelectItem` `bindtap` that reads the current value now sees the value before the selection. Read the new value in `onOpenChange` or `onValueChange` instead.

The internal `order` option of `createLynxParts` press bindings is removed; the consumer handler always runs first.
