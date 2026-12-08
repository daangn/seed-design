import './tag-group-item.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const tagGroupItemSlotNames = [
  [
    "root",
    "seed-tag-group-item__root"
  ],
  [
    "label",
    "seed-tag-group-item__label"
  ]
];

const defaultVariant = {
  "size": "t2",
  "weight": "regular",
  "tone": "neutralSubtle"
};

const compoundVariants = [];

export const tagGroupItemVariantMap = {
  "size": [
    "t2",
    "t3",
    "t4"
  ],
  "weight": [
    "regular",
    "bold"
  ],
  "tone": [
    "neutralSubtle",
    "neutral",
    "brand"
  ]
};

export const tagGroupItemVariantKeys = Object.keys(tagGroupItemVariantMap);

const tagGroupItemCache = new Map();

export function tagGroupItem(props) {
  const key = getVariantKey(props, tagGroupItemVariantMap);
  const cached = key === undefined ? undefined : tagGroupItemCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      tagGroupItemSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) tagGroupItemCache.set(key, result);
  return result;
}

Object.assign(tagGroupItem, { splitVariantProps: (props) => splitVariantProps(props, tagGroupItemVariantMap) });

// @recipe(seed): tag-group-item