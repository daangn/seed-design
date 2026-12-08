import './select-box-group.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {};

const compoundVariants = [];

export const selectBoxGroupVariantMap = {};

export const selectBoxGroupVariantKeys = Object.keys(selectBoxGroupVariantMap);

const selectBoxGroupCache = new Map();

export function selectBoxGroup(props) {
  const key = getVariantKey(props, selectBoxGroupVariantMap);
  const cached = key === undefined ? undefined : selectBoxGroupCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-select-box-group",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) selectBoxGroupCache.set(key, result);
  return result;
}

Object.assign(selectBoxGroup, { splitVariantProps: (props) => splitVariantProps(props, selectBoxGroupVariantMap) });

// @recipe(seed): select-box-group