---
"@seed-design/lynx-react-date-picker": patch
"@seed-design/lynx-react": patch
---

Internal performance change: selecting a date in Lynx `DatePicker` no longer re-renders the root, header, or wheel. Only the calendar and the date cells whose state changed re-render, in one commit. Behavior and public API are unchanged.
