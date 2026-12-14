---
"@seed-design/lynx-react-slider": minor
"@seed-design/lynx-react": minor
---

When a touch release has to wait for the Root measurement, `isDragging` and `activeThumbIndex` now stay set until the final value is applied and committed, instead of clearing at release. The Value Indicator hides together with the commit.

Internal change: Slider values and the press session now come from `sliderPrimitive` in `@seed-design/headless-core`, and `@seed-design/lynx-react-slider` no longer depends on `@seed-design/lynx-react-use-controllable-state`.
