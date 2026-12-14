---
"@seed-design/react-tabs": patch
"@seed-design/react": patch
---

Tabs and ChipTabs: inside `TabsCarousel`, the content of a disabled trigger is no longer a slide, so swiping skips it and the carousel index counts only the contents whose trigger is not disabled, as in Lynx. Before, that content stayed a slide, and swiping onto it showed that content while selecting another tab. Arrow keys, Home, End, `selectNext`, `selectPrev`, and, outside `TabsCarousel`, `contentIndex` and `setContentIndex` also follow a trigger that became disabled after mount; before, they read the disabled triggers only once, when the list mounted.

Internal change: React Tabs selected value now comes from `tabsPrimitive` in `@seed-design/headless-core`. Uncontrolled `onValueChange` is now called synchronously inside the event handler instead of in an effect after commit.
