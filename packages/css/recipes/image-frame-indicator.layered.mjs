import './image-frame-indicator.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {};

const compoundVariants = [];

export const imageFrameIndicatorVariantMap = {};

export const imageFrameIndicatorVariantKeys = Object.keys(imageFrameIndicatorVariantMap);

const imageFrameIndicatorCache = new Map();

export function imageFrameIndicator(props) {
  const key = getVariantKey(props, imageFrameIndicatorVariantMap);
  const cached = key === undefined ? undefined : imageFrameIndicatorCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-image-frame-indicator",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) imageFrameIndicatorCache.set(key, result);
  return result;
}

Object.assign(imageFrameIndicator, { splitVariantProps: (props) => splitVariantProps(props, imageFrameIndicatorVariantMap) });

// @recipe(seed): image-frame-indicator