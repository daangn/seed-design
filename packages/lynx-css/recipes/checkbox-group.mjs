import './checkbox-group.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const checkboxGroupSlotNames = [
  [
    "root",
    "seed-checkbox-group__root"
  ],
  [
    "text",
    "seed-checkbox-group__text"
  ]
];

const defaultVariant = {};

const compoundVariants = [];

export const checkboxGroupVariantMap = {};

export const checkboxGroupVariantKeys = Object.keys(checkboxGroupVariantMap);

const checkboxGroupCache = new Map();

export function checkboxGroup(props) {
  const key = getVariantKey(props, checkboxGroupVariantMap);
  const cached = key === undefined ? undefined : checkboxGroupCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      checkboxGroupSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) checkboxGroupCache.set(key, result);
  return result;
}

Object.assign(checkboxGroup, { splitVariantProps: (props) => splitVariantProps(props, checkboxGroupVariantMap) });

// @recipe(seed): checkbox-group

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const checkboxGroupSeedTagSpec = {
  name: "CheckboxGroup",
  axes: [],
  defaults: {},
};
