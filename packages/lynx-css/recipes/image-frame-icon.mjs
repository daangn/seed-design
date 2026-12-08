import './image-frame-icon.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {};

const compoundVariants = [];

export const imageFrameIconVariantMap = {};

export const imageFrameIconVariantKeys = Object.keys(imageFrameIconVariantMap);

const imageFrameIconCache = new Map();

export function imageFrameIcon(props) {
  const key = getVariantKey(props, imageFrameIconVariantMap);
  const cached = key === undefined ? undefined : imageFrameIconCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-image-frame-icon",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) imageFrameIconCache.set(key, result);
  return result;
}

Object.assign(imageFrameIcon, { splitVariantProps: (props) => splitVariantProps(props, imageFrameIconVariantMap) });

// @recipe(seed): image-frame-icon

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const imageFrameIconSeedTagSpec = {
  name: "ImageFrameIcon",
  axes: [],
  defaults: {},
};
