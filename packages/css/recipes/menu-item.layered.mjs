import './menu-item.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const menuItemSlotNames = [
  [
    "root",
    "seed-menu-item__root"
  ],
  [
    "body",
    "seed-menu-item__body"
  ],
  [
    "label",
    "seed-menu-item__label"
  ],
  [
    "description",
    "seed-menu-item__description"
  ]
];

const defaultVariant = {
  "size": "medium",
  "tone": "neutral"
};

const compoundVariants = [];

export const menuItemVariantMap = {
  "size": [
    "medium",
    "small",
    "responsive"
  ],
  "tone": [
    "neutral",
    "critical"
  ]
};

export const menuItemVariantKeys = Object.keys(menuItemVariantMap);

const menuItemCache = new Map();

export function menuItem(props) {
  const key = getVariantKey(props, menuItemVariantMap);
  const cached = key === undefined ? undefined : menuItemCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      menuItemSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) menuItemCache.set(key, result);
  return result;
}

Object.assign(menuItem, { splitVariantProps: (props) => splitVariantProps(props, menuItemVariantMap) });

// @recipe(seed): menu-item