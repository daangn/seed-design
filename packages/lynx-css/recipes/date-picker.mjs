import './date-picker.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const datePickerSlotNames = [
  [
    "root",
    "seed-date-picker__root"
  ],
  [
    "header",
    "seed-date-picker__header"
  ],
  [
    "headerLabel",
    "seed-date-picker__headerLabel"
  ],
  [
    "headerLabelText",
    "seed-date-picker__headerLabelText"
  ],
  [
    "headerChevron",
    "seed-date-picker__headerChevron"
  ],
  [
    "navigation",
    "seed-date-picker__navigation"
  ],
  [
    "calendar",
    "seed-date-picker__calendar"
  ],
  [
    "weekdayRow",
    "seed-date-picker__weekdayRow"
  ],
  [
    "weekday",
    "seed-date-picker__weekday"
  ],
  [
    "weekdayText",
    "seed-date-picker__weekdayText"
  ],
  [
    "weekRow",
    "seed-date-picker__weekRow"
  ],
  [
    "emptyCell",
    "seed-date-picker__emptyCell"
  ],
  [
    "wheelContainer",
    "seed-date-picker__wheelContainer"
  ],
  [
    "wheelPositioner",
    "seed-date-picker__wheelPositioner"
  ],
  [
    "wheelPopover",
    "seed-date-picker__wheelPopover"
  ]
];

const defaultVariant = {
  "visibleRange": "month",
  "wheelOpen": false,
  "viewEnter": "none",
  "wheelPositioned": false
};

const compoundVariants = [
  {
    "visibleRange": "month",
    "wheelOpen": true
  }
];

export const datePickerVariantMap = {
  "visibleRange": [
    "month",
    "week",
    "twoWeeks"
  ],
  "wheelOpen": [
    true,
    false
  ],
  "viewEnter": [
    "none",
    "next",
    "previous",
    "fade"
  ],
  "wheelPositioned": [
    true,
    false
  ]
};

export const datePickerVariantKeys = Object.keys(datePickerVariantMap);

const datePickerCache = new Map();

export function datePicker(props) {
  const key = getVariantKey(props, datePickerVariantMap);
  const cached = key === undefined ? undefined : datePickerCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      datePickerSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) datePickerCache.set(key, result);
  return result;
}

Object.assign(datePicker, { splitVariantProps: (props) => splitVariantProps(props, datePickerVariantMap) });

// @recipe(seed): date-picker

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const datePickerSeedTagSpec = {
  name: "DatePicker",
  axes: [],
  defaults: {},
};
