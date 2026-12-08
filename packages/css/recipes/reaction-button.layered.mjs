import './reaction-button.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {
  "size": "small"
};

const compoundVariants = [];

export const reactionButtonVariantMap = {
  "size": [
    "xsmall",
    "small"
  ]
};

export const reactionButtonVariantKeys = Object.keys(reactionButtonVariantMap);

const reactionButtonCache = new Map();

export function reactionButton(props) {
  const key = getVariantKey(props, reactionButtonVariantMap);
  const cached = key === undefined ? undefined : reactionButtonCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-reaction-button",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) reactionButtonCache.set(key, result);
  return result;
}

Object.assign(reactionButton, { splitVariantProps: (props) => splitVariantProps(props, reactionButtonVariantMap) });

// @recipe(seed): reaction-button