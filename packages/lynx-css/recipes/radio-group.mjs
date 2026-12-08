import './radio-group.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const radioGroupSlotNames = [
  [
    "root",
    "seed-radio-group__root"
  ],
  [
    "text",
    "seed-radio-group__text"
  ]
];

const defaultVariant = {};

const compoundVariants = [];

export const radioGroupVariantMap = {};

export const radioGroupVariantKeys = Object.keys(radioGroupVariantMap);

const radioGroupCache = new Map();

export function radioGroup(props) {
  const key = getVariantKey(props, radioGroupVariantMap);
  const cached = key === undefined ? undefined : radioGroupCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      radioGroupSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) radioGroupCache.set(key, result);
  return result;
}

Object.assign(radioGroup, { splitVariantProps: (props) => splitVariantProps(props, radioGroupVariantMap) });

// @recipe(seed): radio-group

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const radioGroupSeedTagSpec = {
  name: "RadioGroup",
  axes: [],
  defaults: {},
};
