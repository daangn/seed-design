import './list-header.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {
  "variant": "mediumWeak"
};

const compoundVariants = [];

export const listHeaderVariantMap = {
  "variant": [
    "mediumWeak",
    "boldSolid"
  ]
};

export const listHeaderVariantKeys = Object.keys(listHeaderVariantMap);

const listHeaderCache = new Map();

export function listHeader(props) {
  const key = getVariantKey(props, listHeaderVariantMap);
  const cached = key === undefined ? undefined : listHeaderCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-list-header",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) listHeaderCache.set(key, result);
  return result;
}

Object.assign(listHeader, { splitVariantProps: (props) => splitVariantProps(props, listHeaderVariantMap) });

// @recipe(seed): list-header

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const listHeaderSeedTagSpec = {
  name: "ListHeader",
  axes: ["variant"],
  defaults: { variant: "mediumWeak" },
};
