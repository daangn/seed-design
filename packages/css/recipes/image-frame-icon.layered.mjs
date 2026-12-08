import './image-frame-icon.layered.css';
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