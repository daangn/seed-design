---
"@seed-design/lynx-react-popover": minor
"@seed-design/lynx-react-menu": minor
"@seed-design/lynx-react-select": minor
"@seed-design/lynx-react": minor
---

Popover, HelpBubble, Menu, and Select now position with the same rules as React.

- Popover and HelpBubble with a `top` or `bottom` placement no longer slide up or down over their reference when they do not fit. Like React, they slide only along the placed side and stay next to the reference.
- Popover and HelpBubble accept `slide` (default `true`), as in React. With `slide={false}` they do not slide at all.
- Popover and HelpBubble `flip` accepts an array of fallback placements, as in React. The object form `{ fallbackStrategy, fallbackPlacements }` and its new `PopoverFlipOptions` type are deprecated and will be removed in the next major.
- Menu and Select stay on their initial side unless the other side fits the whole list, and slide only along the placed side. Before, they picked the side with the most space and could also slide up or down over the trigger.
