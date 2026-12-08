import './tag-group.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const tagGroupSlotNames = [
  [
    "root",
    "seed-tag-group__root"
  ],
  [
    "separator",
    "seed-tag-group__separator"
  ]
];

const defaultVariant = {
  "size": "t2",
  "truncate": false
};

const compoundVariants = [
  {
    "size": "t2",
    "truncate": false
  },
  {
    "size": "t3",
    "truncate": false
  },
  {
    "size": "t4",
    "truncate": false
  }
];

export const tagGroupVariantMap = {
  "size": [
    "t2",
    "t3",
    "t4"
  ],
  "truncate": [
    true,
    false
  ]
};

export const tagGroupVariantKeys = Object.keys(tagGroupVariantMap);

const tagGroupCache = new Map();

export function tagGroup(props) {
  const key = getVariantKey(props, tagGroupVariantMap);
  const cached = key === undefined ? undefined : tagGroupCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      tagGroupSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) tagGroupCache.set(key, result);
  return result;
}

Object.assign(tagGroup, { splitVariantProps: (props) => splitVariantProps(props, tagGroupVariantMap) });

// @recipe(seed): tag-group