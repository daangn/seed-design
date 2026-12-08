import './aspect-ratio.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {};

const compoundVariants = [];

export const aspectRatioVariantMap = {};

export const aspectRatioVariantKeys = Object.keys(aspectRatioVariantMap);

const aspectRatioCache = new Map();

export function aspectRatio(props) {
  const key = getVariantKey(props, aspectRatioVariantMap);
  const cached = key === undefined ? undefined : aspectRatioCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-aspect-ratio",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) aspectRatioCache.set(key, result);
  return result;
}

Object.assign(aspectRatio, { splitVariantProps: (props) => splitVariantProps(props, aspectRatioVariantMap) });

// @recipe(seed): aspect-ratio