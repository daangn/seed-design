import './wheel-picker.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const wheelPickerSlotNames = [
  [
    "root",
    "seed-wheel-picker__root"
  ],
  [
    "scrollFog",
    "seed-wheel-picker__scrollFog"
  ],
  [
    "columns",
    "seed-wheel-picker__columns"
  ],
  [
    "column",
    "seed-wheel-picker__column"
  ],
  [
    "item",
    "seed-wheel-picker__item"
  ],
  [
    "itemLabel",
    "seed-wheel-picker__itemLabel"
  ],
  [
    "selectionIndicator",
    "seed-wheel-picker__selectionIndicator"
  ]
];

const defaultVariant = {
  "size": "medium"
};

const compoundVariants = [];

export const wheelPickerVariantMap = {
  "size": [
    "small",
    "medium"
  ]
};

export const wheelPickerVariantKeys = Object.keys(wheelPickerVariantMap);

const wheelPickerCache = new Map();

export function wheelPicker(props) {
  const key = getVariantKey(props, wheelPickerVariantMap);
  const cached = key === undefined ? undefined : wheelPickerCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      wheelPickerSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) wheelPickerCache.set(key, result);
  return result;
}

Object.assign(wheelPicker, { splitVariantProps: (props) => splitVariantProps(props, wheelPickerVariantMap) });

// @recipe(seed): wheel-picker