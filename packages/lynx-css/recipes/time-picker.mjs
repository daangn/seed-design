import './time-picker.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const timePickerSlotNames = [
  [
    "itemLabel",
    "seed-time-picker__itemLabel"
  ]
];

const defaultVariant = {
  "columnType": "period"
};

const compoundVariants = [];

export const timePickerVariantMap = {
  "columnType": [
    "period",
    "hour",
    "minute"
  ]
};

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

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const timePickerSeedTagSpec = {
  name: "TimePicker",
  axes: [],
  defaults: {},
};
