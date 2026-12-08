import './image-frame.css';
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
  ],
  [
    "stroke",
    "seed-image-frame__stroke"
  ],
  [
    "floater",
    "seed-image-frame__floater"
  ]
];

const defaultVariant = {
  "stroke": false,
  "loaded": false,
  "placement": "bottom-end"
};

const compoundVariants = [];

export const imageFrameVariantMap = {
  "stroke": [
    true,
    false
  ],
  "loaded": [
    true,
    false
  ],
  "placement": [
    "top-start",
    "top-center",
    "top-end",
    "middle-start",
    "middle-center",
    "middle-end",
    "bottom-start",
    "bottom-center",
    "bottom-end"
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

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const imageFrameSeedTagSpec = {
  name: "ImageFrame",
  axes: ["stroke"],
  defaults: { stroke: false },
};
