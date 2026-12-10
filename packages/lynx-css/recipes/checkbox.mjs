import './checkbox.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const checkboxSlotNames = [
  [
    "root",
    "seed-checkbox__root"
  ],
  [
    "control",
    "seed-checkbox__control"
  ],
  [
    "label",
    "seed-checkbox__label"
  ]
];

const defaultVariant = {
  "weight": "regular",
  "size": "medium",
  "disabled": false,
  "pressed": false
};

const compoundVariants = [
  {
    "disabled": false,
    "pressed": true
  }
];

export const checkboxVariantMap = {
  "weight": [
    "regular",
    "bold"
  ],
  "size": [
    "medium",
    "large"
  ],
  "disabled": [
    true,
    false
  ],
  "pressed": [
    true,
    false
  ]
};

export const checkboxVariantKeys = Object.keys(checkboxVariantMap);

const checkboxCache = new Map();

export function checkbox(props) {
  const key = getVariantKey(props, checkboxVariantMap);
  const cached = key === undefined ? undefined : checkboxCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      checkboxSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) checkboxCache.set(key, result);
  return result;
}

Object.assign(checkbox, { splitVariantProps: (props) => splitVariantProps(props, checkboxVariantMap) });

// @recipe(seed): checkbox

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const checkboxSeedTagSpec = {
  name: "Checkbox",
  axes: ["weight", "size"],
  defaults: { weight: "regular", size: "medium" },
};
