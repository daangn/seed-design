import './notification-badge-positioner.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {
  "size": "large",
  "attach": "icon"
};

const compoundVariants = [
  {
    "size": "large",
    "attach": "icon"
  },
  {
    "size": "small",
    "attach": "icon"
  },
  {
    "size": "large",
    "attach": "text"
  },
  {
    "size": "small",
    "attach": "text"
  }
];

export const notificationBadgePositionerVariantMap = {
  "attach": [
    "icon",
    "text"
  ],
  "size": [
    "small",
    "large"
  ]
};

export const notificationBadgePositionerVariantKeys = Object.keys(notificationBadgePositionerVariantMap);

const notificationBadgePositionerCache = new Map();

export function notificationBadgePositioner(props) {
  const key = getVariantKey(props, notificationBadgePositionerVariantMap);
  const cached = key === undefined ? undefined : notificationBadgePositionerCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-notification-badge-positioner",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) notificationBadgePositionerCache.set(key, result);
  return result;
}

Object.assign(notificationBadgePositioner, { splitVariantProps: (props) => splitVariantProps(props, notificationBadgePositionerVariantMap) });

// @recipe(seed): notification-badge-positioner