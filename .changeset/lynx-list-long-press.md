---
"@seed-design/lynx-react-use-press-tap": minor
"@seed-design/lynx-react": minor
---

`List.ButtonItem` accepts `onLongPress`. It runs once when the row stays pressed for 500ms, the row stays pressed until release, and the tap after that release does not run `bindtap`. Scrolling or moving more than 10px before then rules the long press out.

`List.ButtonItem` now decides `pressed` on the Main Thread with the same decision as its Scale Feedback, so with a positive `SeedProvider` `scaleFeedbackDelay` its pressed background inside a scroll container also waits for the delay.

`useMainThreadPress` accepts `onLongPress`, `mainThreadOnLongPress`, and `longPressDuration`, and returns `bindtap` and `main-thread:bindtap` for `onTap` and `mainThreadOnTap`, which skip the tap that follows a long press.
