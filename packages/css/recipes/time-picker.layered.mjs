import './time-picker.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const timePickerSlotNames = [
  [
    "root",
    "seed-time-picker__root"
  ],
  [
    "periodColumn",
    "seed-time-picker__periodColumn"
  ],
  [
    "hourColumn",
    "seed-time-picker__hourColumn"
  ],
  [
    "minuteColumn",
    "seed-time-picker__minuteColumn"
  ],
  [
    "item",
    "seed-time-picker__item"
  ]
];

const defaultVariant = {};

const compoundVariants = [];

export const timePickerVariantMap = {};

export const timePickerVariantKeys = Object.keys(timePickerVariantMap);

const timePickerCache = new Map();

export function timePicker(props) {
  const key = getVariantKey(props, timePickerVariantMap);
  const cached = key === undefined ? undefined : timePickerCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      timePickerSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) timePickerCache.set(key, result);
  return result;
}

Object.assign(timePicker, { splitVariantProps: (props) => splitVariantProps(props, timePickerVariantMap) });

// @recipe(seed): time-picker