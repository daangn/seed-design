---
"@seed-design/react-select": patch
"@seed-design/react": patch
---

Select caps the list height to the space left before choosing its side, as Menu and the Lynx Select do. Before, it chose the side with the full list height and capped it afterwards. Internal change: Select and Menu read their flip, shift, and size rule from `listPositioning` in `@seed-design/headless-core`.
