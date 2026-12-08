import './slider.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const sliderSlotNames = [
  [
    "root",
    "seed-slider__root"
  ],
  [
    "track",
    "seed-slider__track"
  ],
  [
    "control",
    "seed-slider__control"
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
    "tick",
    "seed-slider__tick"
  ],
  [
    "markers",
    "seed-slider__markers"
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
  ]
];

const defaultVariant = {};

const compoundVariants = [];

export const sliderVariantMap = {};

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