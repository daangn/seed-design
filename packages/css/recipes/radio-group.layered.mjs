import './radio-group.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {};

const compoundVariants = [];

export const radioGroupVariantMap = {};

export const radioGroupVariantKeys = Object.keys(radioGroupVariantMap);

const radioGroupCache = new Map();

export function radioGroup(props) {
  const key = getVariantKey(props, radioGroupVariantMap);
  const cached = key === undefined ? undefined : radioGroupCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-radio-group",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) radioGroupCache.set(key, result);
  return result;
}

Object.assign(radioGroup, { splitVariantProps: (props) => splitVariantProps(props, radioGroupVariantMap) });

// @recipe(seed): radio-group