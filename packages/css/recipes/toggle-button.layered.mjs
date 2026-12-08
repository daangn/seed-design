import './toggle-button.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {
  "variant": "brandSolid",
  "size": "small"
};

const compoundVariants = [];

export const toggleButtonVariantMap = {
  "variant": [
    "brandSolid",
    "neutralWeak"
  ],
  "size": [
    "xsmall",
    "small"
  ]
};

export const toggleButtonVariantKeys = Object.keys(toggleButtonVariantMap);

const toggleButtonCache = new Map();

export function toggleButton(props) {
  const key = getVariantKey(props, toggleButtonVariantMap);
  const cached = key === undefined ? undefined : toggleButtonCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-toggle-button",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) toggleButtonCache.set(key, result);
  return result;
}

Object.assign(toggleButton, { splitVariantProps: (props) => splitVariantProps(props, toggleButtonVariantMap) });

// @recipe(seed): toggle-button