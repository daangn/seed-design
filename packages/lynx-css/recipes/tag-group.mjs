import './tag-group.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const tagGroupSlotNames = [
  [
    "root",
    "seed-tag-group__root"
  ],
  [
    "separatorWrapper",
    "seed-tag-group__separatorWrapper"
  ],
  [
    "separator",
    "seed-tag-group__separator"
  ]
];

const defaultVariant = {
  "size": "t2"
};

const compoundVariants = [];

export const tagGroupVariantMap = {
  "size": [
    "t2",
    "t3",
    "t4"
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

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const tagGroupSeedTagSpec = {
  name: "TagGroup",
  axes: ["size"],
  defaults: { size: "t2" },
};
