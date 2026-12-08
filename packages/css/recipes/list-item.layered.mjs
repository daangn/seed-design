import './list-item.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const listItemSlotNames = [
  [
    "root",
    "seed-list-item__root"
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
  ]
];

const defaultVariant = {
  "highlighted": false
};

const compoundVariants = [];

export const listItemVariantMap = {
  "highlighted": [
    false,
    true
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