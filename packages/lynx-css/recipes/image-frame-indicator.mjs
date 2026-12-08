import './image-frame-indicator.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const imageFrameIndicatorSlotNames = [
  [
    "root",
    "seed-image-frame-indicator__root"
  ],
  [
    "label",
    "seed-image-frame-indicator__label"
  ]
];

const defaultVariant = {};

const compoundVariants = [];

export const imageFrameIndicatorVariantMap = {};

export const imageFrameIndicatorVariantKeys = Object.keys(imageFrameIndicatorVariantMap);

const imageFrameIndicatorCache = new Map();

export function imageFrameIndicator(props) {
  const key = getVariantKey(props, imageFrameIndicatorVariantMap);
  const cached = key === undefined ? undefined : imageFrameIndicatorCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      imageFrameIndicatorSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) imageFrameIndicatorCache.set(key, result);
  return result;
}

Object.assign(imageFrameIndicator, { splitVariantProps: (props) => splitVariantProps(props, imageFrameIndicatorVariantMap) });

// @recipe(seed): image-frame-indicator

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const imageFrameIndicatorSeedTagSpec = {
  name: "ImageFrameIndicator",
  axes: [],
  defaults: {},
};
