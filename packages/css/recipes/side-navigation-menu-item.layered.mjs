import './side-navigation-menu-item.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const sideNavigationMenuItemSlotNames = [
  [
    "root",
    "seed-side-navigation-menu-item__root"
  ],
  [
    "prefixIcon",
    "seed-side-navigation-menu-item__prefixIcon"
  ],
  [
    "label",
    "seed-side-navigation-menu-item__label"
  ],
  [
    "suffixIcon",
    "seed-side-navigation-menu-item__suffixIcon"
  ],
  [
    "panel",
    "seed-side-navigation-menu-item__panel"
  ]
];

const defaultVariant = {};

const compoundVariants = [];

export const sideNavigationMenuItemVariantMap = {};

export const sideNavigationMenuItemVariantKeys = Object.keys(sideNavigationMenuItemVariantMap);

const sideNavigationMenuItemCache = new Map();

export function sideNavigationMenuItem(props) {
  const key = getVariantKey(props, sideNavigationMenuItemVariantMap);
  const cached = key === undefined ? undefined : sideNavigationMenuItemCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      sideNavigationMenuItemSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) sideNavigationMenuItemCache.set(key, result);
  return result;
}

Object.assign(sideNavigationMenuItem, { splitVariantProps: (props) => splitVariantProps(props, sideNavigationMenuItemVariantMap) });

// @recipe(seed): side-navigation-menu-item