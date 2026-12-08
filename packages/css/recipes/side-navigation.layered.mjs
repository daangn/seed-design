import './side-navigation.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const sideNavigationSlotNames = [
  [
    "root",
    "seed-side-navigation__root"
  ],
  [
    "header",
    "seed-side-navigation__header"
  ],
  [
    "content",
    "seed-side-navigation__content"
  ],
  [
    "footer",
    "seed-side-navigation__footer"
  ],
  [
    "group",
    "seed-side-navigation__group"
  ],
  [
    "groupLabel",
    "seed-side-navigation__groupLabel"
  ],
  [
    "trigger",
    "seed-side-navigation__trigger"
  ]
];

const defaultVariant = {
  "tone": "neutral"
};

const compoundVariants = [];

export const sideNavigationVariantMap = {
  "tone": [
    "neutral",
    "transparent"
  ]
};

export const sideNavigationVariantKeys = Object.keys(sideNavigationVariantMap);

const sideNavigationCache = new Map();

export function sideNavigation(props) {
  const key = getVariantKey(props, sideNavigationVariantMap);
  const cached = key === undefined ? undefined : sideNavigationCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      sideNavigationSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) sideNavigationCache.set(key, result);
  return result;
}

Object.assign(sideNavigation, { splitVariantProps: (props) => splitVariantProps(props, sideNavigationVariantMap) });

// @recipe(seed): side-navigation