---
"@seed-design/react-popover": patch
"@seed-design/lynx-react-popover": patch
---

Internal change: Popover open state and the `closeOnInteractOutside` check now come from `popoverPrimitive` in `@seed-design/headless-core`. In React, uncontrolled `onOpenChange` is now called synchronously inside the event handler instead of in an effect after commit. In Lynx, `PopoverTrigger` no longer re-renders on touch start and end, and a controlled `open` change renders `PopoverRoot` one time fewer.
