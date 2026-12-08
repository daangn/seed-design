import './manner-temp-badge.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {
  "level": "l1"
};

const compoundVariants = [];

export const mannerTempBadgeVariantMap = {
  "level": [
    "l1",
    "l2",
    "l3",
    "l4",
    "l5",
    "l6",
    "l7",
    "l8",
    "l9",
    "l10"
  ]
};

export const mannerTempBadgeVariantKeys = Object.keys(mannerTempBadgeVariantMap);

const mannerTempBadgeCache = new Map();

export function mannerTempBadge(props) {
  const key = getVariantKey(props, mannerTempBadgeVariantMap);
  const cached = key === undefined ? undefined : mannerTempBadgeCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-manner-temp-badge",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) mannerTempBadgeCache.set(key, result);
  return result;
}

Object.assign(mannerTempBadge, { splitVariantProps: (props) => splitVariantProps(props, mannerTempBadgeVariantMap) });

// @recipe(seed): manner-temp-badge