import './notification-badge.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {
  "size": "large"
};

const compoundVariants = [];

export const notificationBadgeVariantMap = {
  "size": [
    "small",
    "large"
  ]
};

export const notificationBadgeVariantKeys = Object.keys(notificationBadgeVariantMap);

const notificationBadgeCache = new Map();

export function notificationBadge(props) {
  const key = getVariantKey(props, notificationBadgeVariantMap);
  const cached = key === undefined ? undefined : notificationBadgeCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-notification-badge",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) notificationBadgeCache.set(key, result);
  return result;
}

Object.assign(notificationBadge, { splitVariantProps: (props) => splitVariantProps(props, notificationBadgeVariantMap) });

// @recipe(seed): notification-badge