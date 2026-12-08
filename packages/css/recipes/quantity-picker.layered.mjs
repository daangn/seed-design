import './quantity-picker.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const quantityPickerSlotNames = [
  [
    "root",
    "seed-quantity-picker__root"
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
  "size": "medium"
};

const compoundVariants = [];

export const quantityPickerVariantMap = {
  "layout": [
    "hug",
    "fill"
  ],
  "size": [
    "small",
    "medium",
    "large"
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