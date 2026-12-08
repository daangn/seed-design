import './skeleton.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {
  "radius": 8,
  "tone": "neutral"
};

const compoundVariants = [];

export const skeletonVariantMap = {
  "radius": [
    "0",
    "8",
    "16",
    "full"
  ],
  "tone": [
    "neutral",
    "magic"
  ]
};

export const skeletonVariantKeys = Object.keys(skeletonVariantMap);

const skeletonCache = new Map();

export function skeleton(props) {
  const key = getVariantKey(props, skeletonVariantMap);
  const cached = key === undefined ? undefined : skeletonCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-skeleton",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) skeletonCache.set(key, result);
  return result;
}

Object.assign(skeleton, { splitVariantProps: (props) => splitVariantProps(props, skeletonVariantMap) });

// @recipe(seed): skeleton