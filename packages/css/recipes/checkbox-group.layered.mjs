import './checkbox-group.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {};

const compoundVariants = [];

export const checkboxGroupVariantMap = {};

export const checkboxGroupVariantKeys = Object.keys(checkboxGroupVariantMap);

const checkboxGroupCache = new Map();

export function checkboxGroup(props) {
  const key = getVariantKey(props, checkboxGroupVariantMap);
  const cached = key === undefined ? undefined : checkboxGroupCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-checkbox-group",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) checkboxGroupCache.set(key, result);
  return result;
}

Object.assign(checkboxGroup, { splitVariantProps: (props) => splitVariantProps(props, checkboxGroupVariantMap) });

// @recipe(seed): checkbox-group