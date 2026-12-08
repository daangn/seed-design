import './content-placeholder.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const contentPlaceholderSlotNames = [
  [
    "root",
    "seed-content-placeholder__root"
  ],
  [
    "asset",
    "seed-content-placeholder__asset"
  ]
];

const defaultVariant = {
  "type": "default"
};

const compoundVariants = [];

export const contentPlaceholderVariantMap = {
  "type": [
    "default",
    "buySell",
    "car",
    "commerce",
    "coupon",
    "food",
    "group",
    "image",
    "jobs",
    "business",
    "post",
    "realty"
  ]
};

export const contentPlaceholderVariantKeys = Object.keys(contentPlaceholderVariantMap);

const contentPlaceholderCache = new Map();

export function contentPlaceholder(props) {
  const key = getVariantKey(props, contentPlaceholderVariantMap);
  const cached = key === undefined ? undefined : contentPlaceholderCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      contentPlaceholderSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) contentPlaceholderCache.set(key, result);
  return result;
}

Object.assign(contentPlaceholder, { splitVariantProps: (props) => splitVariantProps(props, contentPlaceholderVariantMap) });

// @recipe(seed): content-placeholder