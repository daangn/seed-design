import './menu.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const menuSlotNames = [
  [
    "positioner",
    "seed-menu__positioner"
  ],
  [
    "content",
    "seed-menu__content"
  ],
  [
    "scrollArea",
    "seed-menu__scrollArea"
  ],
  [
    "group",
    "seed-menu__group"
  ],
  [
    "groupLabel",
    "seed-menu__groupLabel"
  ]
];

const defaultVariant = {
  "size": "medium"
};

const compoundVariants = [];

export const menuVariantMap = {
  "size": [
    "medium",
    "small",
    "responsive"
  ]
};

export const menuVariantKeys = Object.keys(menuVariantMap);

const menuCache = new Map();

export function menu(props) {
  const key = getVariantKey(props, menuVariantMap);
  const cached = key === undefined ? undefined : menuCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      menuSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) menuCache.set(key, result);
  return result;
}

Object.assign(menu, { splitVariantProps: (props) => splitVariantProps(props, menuVariantMap) });

// @recipe(seed): menu