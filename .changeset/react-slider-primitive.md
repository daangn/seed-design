---
"@seed-design/react-slider": patch
"@seed-design/react": patch
---

Slider now normalizes values as Lynx Slider does. `defaultValues`, controlled `values`, and the default `[(min + max) / 2]` snap to the step grid or to `allowedValues` and are sorted ascending. With `min={0}` and `max={5}`, the default value is `3` instead of `2.5`, and `values={[72, 18]}` with `step={10}` renders `[20, 70]`. A controlled `values={[]}` also becomes `[(min + max) / 2]`, so it renders one thumb and the hidden input submits that value. This changes `aria-valuenow`, the hidden input value, and `values` in `useSliderContext`.

A drag that ends after `disabled` or `readOnly` turns on no longer calls `onValuesCommit`. Home and End move to the lowest and highest of `allowedValues` even when the list is not sorted.

Internal change: values and the press session now come from `sliderPrimitive` in `@seed-design/headless-core`, and `@seed-design/react-slider` no longer depends on `@radix-ui/react-use-controllable-state`.
