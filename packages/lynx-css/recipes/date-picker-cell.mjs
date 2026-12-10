import './date-picker-cell.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const datePickerCellSlotNames = [
  [
    "root",
    "seed-date-picker-cell__root"
  ],
  [
    "rangeBackground",
    "seed-date-picker-cell__rangeBackground"
  ],
  [
    "visual",
    "seed-date-picker-cell__visual"
  ],
  [
    "pressedOverlay",
    "seed-date-picker-cell__pressedOverlay"
  ],
  [
    "content",
    "seed-date-picker-cell__content"
  ],
  [
    "day",
    "seed-date-picker-cell__day"
  ],
  [
    "dayText",
    "seed-date-picker-cell__dayText"
  ]
];

const defaultVariant = {
  "rangeBackground": "none",
  "visual": "none",
  "tone": "default",
  "strikethrough": false,
  "interactive": false,
  "pressed": false
};

const compoundVariants = [
  {
    "interactive": true,
    "pressed": true,
    "visual": "none"
  },
  {
    "interactive": true,
    "pressed": true,
    "visual": "today"
  }
];

export const datePickerCellVariantMap = {
  "rangeBackground": [
    "none",
    "full",
    "start",
    "end"
  ],
  "visual": [
    "none",
    "today",
    "selected",
    "readOnly"
  ],
  "tone": [
    "default",
    "inverse",
    "disabled"
  ],
  "strikethrough": [
    true,
    false
  ],
  "interactive": [
    true,
    false
  ],
  "pressed": [
    true,
    false
  ]
};

export const datePickerCellVariantKeys = Object.keys(datePickerCellVariantMap);

const datePickerCellCache = new Map();

export function datePickerCell(props) {
  const key = getVariantKey(props, datePickerCellVariantMap);
  const cached = key === undefined ? undefined : datePickerCellCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      datePickerCellSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) datePickerCellCache.set(key, result);
  return result;
}

Object.assign(datePickerCell, { splitVariantProps: (props) => splitVariantProps(props, datePickerCellVariantMap) });

// @recipe(seed): date-picker-cell

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const datePickerCellSeedTagSpec = {
  name: "DatePickerCell",
  axes: [],
  defaults: {},
};
