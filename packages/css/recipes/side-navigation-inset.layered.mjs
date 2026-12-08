import './side-navigation-inset.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {};

const compoundVariants = [];

export const sideNavigationInsetVariantMap = {};

export const sideNavigationInsetVariantKeys = Object.keys(sideNavigationInsetVariantMap);

const sideNavigationInsetCache = new Map();

export function sideNavigationInset(props) {
  const key = getVariantKey(props, sideNavigationInsetVariantMap);
  const cached = key === undefined ? undefined : sideNavigationInsetCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-side-navigation-inset",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) sideNavigationInsetCache.set(key, result);
  return result;
}

Object.assign(sideNavigationInset, { splitVariantProps: (props) => splitVariantProps(props, sideNavigationInsetVariantMap) });

// @recipe(seed): side-navigation-inset