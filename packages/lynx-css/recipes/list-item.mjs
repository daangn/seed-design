import './list-item.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const listItemSlotNames = [
  [
    "root",
    "seed-list-item__root"
  ],
  [
    "highlightedOverlay",
    "seed-list-item__highlightedOverlay"
  ],
  [
    "pressedOverlay",
    "seed-list-item__pressedOverlay"
  ],
  [
    "layout",
    "seed-list-item__layout"
  ],
  [
    "content",
    "seed-list-item__content"
  ],
  [
    "title",
    "seed-list-item__title"
  ],
  [
    "detail",
    "seed-list-item__detail"
  ],
  [
    "prefix",
    "seed-list-item__prefix"
  ],
  [
    "suffix",
    "seed-list-item__suffix"
  ],
  [
    "prefixIcon",
    "seed-list-item__prefixIcon"
  ],
  [
    "suffixIcon",
    "seed-list-item__suffixIcon"
  ]
];

const defaultVariant = {
  "interactive": false,
  "highlighted": false,
  "pressed": false,
  "disabled": false
};

const compoundVariants = [
  {
    "interactive": true,
    "disabled": false
  }
];

export const listItemVariantMap = {
  "interactive": [
    true,
    false
  ],
  "highlighted": [
    true,
    false
  ],
  "pressed": [
    true,
    false
  ],
  "disabled": [
    true,
    false
  ]
};

export const listItemVariantKeys = Object.keys(listItemVariantMap);

const listItemCache = new Map();

export function listItem(props) {
  const key = getVariantKey(props, listItemVariantMap);
  const cached = key === undefined ? undefined : listItemCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      listItemSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) listItemCache.set(key, result);
  return result;
}

Object.assign(listItem, { splitVariantProps: (props) => splitVariantProps(props, listItemVariantMap) });

// @recipe(seed): list-item

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const listItemSeedTagSpec = {
  name: "ListItem",
  axes: [],
  defaults: {},
};
