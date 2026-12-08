import './image-frame.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const imageFrameSlotNames = [
  [
    "root",
    "seed-image-frame__root"
  ],
  [
    "content",
    "seed-image-frame__content"
  ],
  [
    "fallback",
    "seed-image-frame__fallback"
  ]
];

const defaultVariant = {
  "stroke": false
};

const compoundVariants = [];

export const imageFrameVariantMap = {
  "stroke": [
    true,
    false
  ]
};

export const imageFrameVariantKeys = Object.keys(imageFrameVariantMap);

const imageFrameCache = new Map();

export function imageFrame(props) {
  const key = getVariantKey(props, imageFrameVariantMap);
  const cached = key === undefined ? undefined : imageFrameCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      imageFrameSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) imageFrameCache.set(key, result);
  return result;
}

Object.assign(imageFrame, { splitVariantProps: (props) => splitVariantProps(props, imageFrameVariantMap) });

// @recipe(seed): image-frame