import './menu-sheet.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const menuSheetSlotNames = [
  [
    "backdrop",
    "seed-menu-sheet__backdrop"
  ],
  [
    "positioner",
    "seed-menu-sheet__positioner"
  ],
  [
    "content",
    "seed-menu-sheet__content"
  ],
  [
    "header",
    "seed-menu-sheet__header"
  ],
  [
    "title",
    "seed-menu-sheet__title"
  ],
  [
    "description",
    "seed-menu-sheet__description"
  ],
  [
    "list",
    "seed-menu-sheet__list"
  ],
  [
    "group",
    "seed-menu-sheet__group"
  ],
  [
    "footer",
    "seed-menu-sheet__footer"
  ],
  [
    "closeButton",
    "seed-menu-sheet__closeButton"
  ]
];

const defaultVariant = {
  "skipAnimation": false
};

const compoundVariants = [];

export const menuSheetVariantMap = {
  "skipAnimation": [
    false
  ]
};

export const menuSheetVariantKeys = Object.keys(menuSheetVariantMap);

const menuSheetCache = new Map();

export function menuSheet(props) {
  const key = getVariantKey(props, menuSheetVariantMap);
  const cached = key === undefined ? undefined : menuSheetCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      menuSheetSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) menuSheetCache.set(key, result);
  return result;
}

Object.assign(menuSheet, { splitVariantProps: (props) => splitVariantProps(props, menuSheetVariantMap) });

// @recipe(seed): menu-sheet