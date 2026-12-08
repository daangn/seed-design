import './quantity-picker.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const quantityPickerSlotNames = [
  [
    "root",
    "seed-quantity-picker__root"
  ],
  [
    "stroke",
    "seed-quantity-picker__stroke"
  ],
  [
    "decrementButton",
    "seed-quantity-picker__decrementButton"
  ],
  [
    "decrementIcon",
    "seed-quantity-picker__decrementIcon"
  ],
  [
    "valueDisplay",
    "seed-quantity-picker__valueDisplay"
  ],
  [
    "valueDisplayPlaceholder",
    "seed-quantity-picker__valueDisplayPlaceholder"
  ],
  [
    "valueDisplayText",
    "seed-quantity-picker__valueDisplayText"
  ],
  [
    "divider",
    "seed-quantity-picker__divider"
  ],
  [
    "incrementButton",
    "seed-quantity-picker__incrementButton"
  ],
  [
    "incrementIcon",
    "seed-quantity-picker__incrementIcon"
  ]
];

const defaultVariant = {
  "layout": "hug",
  "size": "medium",
  "invalid": false,
  "disabled": false,
  "pressed": false,
  "loading": false
};

const compoundVariants = [
  {
    "disabled": false,
    "loading": false
  }
];

export const quantityPickerVariantMap = {
  "layout": [
    "hug",
    "fill"
  ],
  "size": [
    "small",
    "medium",
    "large"
  ],
  "invalid": [
    true,
    false
  ],
  "disabled": [
    true,
    false
  ],
  "pressed": [
    true,
    false
  ],
  "loading": [
    true,
    false
  ]
};

export const quantityPickerVariantKeys = Object.keys(quantityPickerVariantMap);

const quantityPickerCache = new Map();

export function quantityPicker(props) {
  const key = getVariantKey(props, quantityPickerVariantMap);
  const cached = key === undefined ? undefined : quantityPickerCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      quantityPickerSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) quantityPickerCache.set(key, result);
  return result;
}

Object.assign(quantityPicker, { splitVariantProps: (props) => splitVariantProps(props, quantityPickerVariantMap) });

// @recipe(seed): quantity-picker

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const quantityPickerSeedTagSpec = {
  name: "QuantityPicker",
  axes: ["size"],
  defaults: { size: "medium" },
};
