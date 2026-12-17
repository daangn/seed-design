---
"@seed-design/domain": major
"@seed-design/react": patch
"@seed-design/react-date-picker": patch
"@seed-design/react-floating": patch
"@seed-design/react-menu": patch
"@seed-design/react-navigation-menu": patch
"@seed-design/react-pagination": patch
"@seed-design/react-popover": patch
"@seed-design/react-progress": patch
"@seed-design/react-pull-to-refresh": patch
"@seed-design/react-segmented-text-input": patch
"@seed-design/react-select": patch
"@seed-design/react-slider": patch
"@seed-design/react-time-picker": patch
"@seed-design/lynx-react": minor
"@seed-design/lynx-react-bottom-sheet": minor
"@seed-design/lynx-react-date-picker": patch
"@seed-design/lynx-react-floating": patch
"@seed-design/lynx-react-menu": patch
"@seed-design/lynx-react-popover": minor
"@seed-design/lynx-react-progress": patch
"@seed-design/lynx-react-pull-to-refresh": patch
"@seed-design/lynx-react-segmented-text-input": patch
"@seed-design/lynx-react-select": patch
"@seed-design/lynx-react-slider": patch
"@seed-design/lynx-react-text-field": patch
"@seed-design/lynx-react-time-picker": patch
---

Share pure domain logic across React and Lynx via `@seed-design/domain` subpaths (`calendar`, `slider`, `pull`, `sheet-drag`, `positioning`, `field`, `pagination`, `segmented-input`, `time-picker`, `progress`, `graphemes`), including:

- DatePicker: fix the `9999-12-31` calendar boundary, align empty `multiple` selection handling, and start weeks on Sunday by default when `weekStartsOn` is omitted.
- Slider: unify value snapping/decimal precision and drag session handling, and cancel drag state on `pointercancel` and `lostpointercapture` in React.
- PullToRefresh: drive both React and Lynx with the shared pull session and rubber-band resistance.
- BottomSheet (Lynx): move drag/snap math and scroll handoff owner rules to `@seed-design/domain/sheet-drag`.
- Floating / Popover / Menu / Select: share `getTransformOrigin`, `normalizePositioning` (`slide` and array `flip` in Lynx Popover/HelpBubble), and `listPositioning` rules across React and Lynx.
