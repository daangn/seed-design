import './menu-sheet.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const menuSheetSlotNames = [
  [
    "positioner",
    "seed-menu-sheet__positioner"
  ],
  [
    "backdrop",
    "seed-menu-sheet__backdrop"
  ],
  [
    "content",
    "seed-menu-sheet__content"
  ],
  [
    "contentInner",
    "seed-menu-sheet__contentInner"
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
    "listContent",
    "seed-menu-sheet__listContent"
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
  ],
  [
    "closeButtonLabel",
    "seed-menu-sheet__closeButtonLabel"
  ]
];

const defaultVariant = {
  "skipAnimation": false,
  "closeButtonPressed": false
};

const compoundVariants = [];

export const menuSheetVariantMap = {
  "skipAnimation": [
    true,
    false
  ],
  "closeButtonPressed": [
    true,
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

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const menuSheetSeedTagSpec = {
  name: "MenuSheet",
  axes: [],
  defaults: {},
};
