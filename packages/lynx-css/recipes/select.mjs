import './select.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const selectSlotNames = [
  [
    "positioner",
    "seed-select__positioner"
  ],
  [
    "content",
    "seed-select__content"
  ],
  [
    "scrollArea",
    "seed-select__scrollArea"
  ],
  [
    "scrollContent",
    "seed-select__scrollContent"
  ],
  [
    "group",
    "seed-select__group"
  ],
  [
    "groupLabel",
    "seed-select__groupLabel"
  ],
  [
    "separator",
    "seed-select__separator"
  ]
];

const defaultVariant = {
  "size": "large",
  "open": false,
  "positioned": false
};

const compoundVariants = [
  {
    "positioned": false
  }
];

export const selectVariantMap = {
  "size": [
    "large",
    "medium"
  ],
  "open": [
    true,
    false
  ],
  "positioned": [
    true,
    false
  ]
};

export const selectVariantKeys = Object.keys(selectVariantMap);

const selectCache = new Map();

export function select(props) {
  const key = getVariantKey(props, selectVariantMap);
  const cached = key === undefined ? undefined : selectCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      selectSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) selectCache.set(key, result);
  return result;
}

Object.assign(select, { splitVariantProps: (props) => splitVariantProps(props, selectVariantMap) });

// @recipe(seed): select

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const selectSeedTagSpec = {
  name: "Select",
  axes: ["size"],
  defaults: { size: "large" },
};
