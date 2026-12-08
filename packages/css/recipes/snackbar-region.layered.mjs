import './snackbar-region.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {};

const compoundVariants = [];

export const snackbarRegionVariantMap = {};

export const snackbarRegionVariantKeys = Object.keys(snackbarRegionVariantMap);

const snackbarRegionCache = new Map();

export function snackbarRegion(props) {
  const key = getVariantKey(props, snackbarRegionVariantMap);
  const cached = key === undefined ? undefined : snackbarRegionCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-snackbar-region",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) snackbarRegionCache.set(key, result);
  return result;
}

Object.assign(snackbarRegion, { splitVariantProps: (props) => splitVariantProps(props, snackbarRegionVariantMap) });

// @recipe(seed): snackbar-region