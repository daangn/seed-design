import './image-frame-reaction-button.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const imageFrameReactionButtonSlotNames = [
  [
    "root",
    "seed-image-frame-reaction-button__root"
  ],
  [
    "fillIcon",
    "seed-image-frame-reaction-button__fillIcon"
  ],
  [
    "lineIcon",
    "seed-image-frame-reaction-button__lineIcon"
  ]
];

const defaultVariant = {};

const compoundVariants = [];

export const imageFrameReactionButtonVariantMap = {};

export const imageFrameReactionButtonVariantKeys = Object.keys(imageFrameReactionButtonVariantMap);

const imageFrameReactionButtonCache = new Map();

export function imageFrameReactionButton(props) {
  const key = getVariantKey(props, imageFrameReactionButtonVariantMap);
  const cached = key === undefined ? undefined : imageFrameReactionButtonCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      imageFrameReactionButtonSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) imageFrameReactionButtonCache.set(key, result);
  return result;
}

Object.assign(imageFrameReactionButton, { splitVariantProps: (props) => splitVariantProps(props, imageFrameReactionButtonVariantMap) });

// @recipe(seed): image-frame-reaction-button

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const imageFrameReactionButtonSeedTagSpec = {
  name: "ImageFrameReactionButton",
  axes: [],
  defaults: {},
};
