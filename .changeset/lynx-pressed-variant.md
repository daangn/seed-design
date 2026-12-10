---
"@seed-design/lynx-css": minor
"@seed-design/lynx-react": patch
---

Lynx press colors now follow the Main Thread press decision instead of the engine's `:active` state, so the color and Scale Feedback start and end together.

- With `SeedProvider` `scaleFeedbackDelay` set above 0, the press color inside a scroll container turns on after that delay, never turns on when the touch starts scrolling first, and turns off when the touch moves more than 10px. A tap shorter than the delay shows the color briefly on release.
- Outside a scroll container, or without a positive `scaleFeedbackDelay`, the color turns on at touch-down as before.
- `@seed-design/lynx-css` recipes no longer contain `:active` selectors. Recipes that colored a press only through `:active` gain a `pressed` variant (`checkbox`, `segmented-control`, `reaction-button`, `date-picker-cell`) or a `closeButtonPressed` variant (`callout`), and AppBar buttons use `seed-app-bar__icon-button-pressed` and `seed-app-bar__text-button-pressed` classes. Custom components built on these recipes must pass `pressed` to keep a press color.
- Components that had no pressed state (AppBar buttons, the Callout close button, SegmentedControl items, DatePicker cells) now render on press start and press end.
