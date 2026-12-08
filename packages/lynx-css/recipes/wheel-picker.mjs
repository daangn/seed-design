import './wheel-picker.css';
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
    "track",
    "seed-wheel-picker__track"
  ],
  [
    "sizingContent",
    "seed-wheel-picker__sizingContent"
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
    "itemText",
    "seed-wheel-picker__itemText"
  ],
  [
    "selectionIndicator",
    "seed-wheel-picker__selectionIndicator"
  ]
];

const defaultVariant = {
  "size": "medium",
  "selected": false,
  "disabled": false
};

const compoundVariants = [
  {
    "selected": true,
    "disabled": true
  }
];

export const wheelPickerVariantMap = {
  "size": [
    "small",
    "medium"
  ],
  "selected": [
    true,
    false
  ],
  "disabled": [
    true,
    false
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

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const wheelPickerSeedTagSpec = {
  name: "WheelPicker",
  axes: ["size"],
  defaults: { size: "medium" },
};
