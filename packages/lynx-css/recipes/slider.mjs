import './slider.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const sliderSlotNames = [
  [
    "root",
    "seed-slider__root"
  ],
  [
    "control",
    "seed-slider__control"
  ],
  [
    "track",
    "seed-slider__track"
  ],
  [
    "range",
    "seed-slider__range"
  ],
  [
    "thumb",
    "seed-slider__thumb"
  ],
  [
    "markers",
    "seed-slider__markers"
  ],
  [
    "valueIndicatorMotion",
    "seed-slider__valueIndicatorMotion"
  ],
  [
    "valueIndicatorRoot",
    "seed-slider__valueIndicatorRoot"
  ],
  [
    "valueIndicatorArrow",
    "seed-slider__valueIndicatorArrow"
  ],
  [
    "valueIndicatorArrowTip",
    "seed-slider__valueIndicatorArrowTip"
  ],
  [
    "valueIndicatorLabel",
    "seed-slider__valueIndicatorLabel"
  ]
];

const defaultVariant = {
  "disabled": false,
  "dragging": false,
  "thumbDragging": false,
  "valueIndicatorShown": false,
  "valueIndicatorEverShown": false
};

const compoundVariants = [];

export const sliderVariantMap = {
  "disabled": [
    true,
    false
  ],
  "dragging": [
    true,
    false
  ],
  "thumbDragging": [
    true,
    false
  ],
  "valueIndicatorShown": [
    true,
    false
  ],
  "valueIndicatorEverShown": [
    true,
    false
  ]
};

export const sliderVariantKeys = Object.keys(sliderVariantMap);

const sliderCache = new Map();

export function slider(props) {
  const key = getVariantKey(props, sliderVariantMap);
  const cached = key === undefined ? undefined : sliderCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      sliderSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) sliderCache.set(key, result);
  return result;
}

Object.assign(slider, { splitVariantProps: (props) => splitVariantProps(props, sliderVariantMap) });

// @recipe(seed): slider

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const sliderSeedTagSpec = {
  name: "Slider",
  axes: [],
  defaults: {},
};
