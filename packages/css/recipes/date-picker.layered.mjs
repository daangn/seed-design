import './date-picker.layered.css';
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
    "headerChevron",
    "seed-date-picker__headerChevron"
  ],
  [
    "navigation",
    "seed-date-picker__navigation"
  ],
  [
    "navigationButton",
    "seed-date-picker__navigationButton"
  ],
  [
    "twoMonthHeader",
    "seed-date-picker__twoMonthHeader"
  ],
  [
    "twoMonthLabel",
    "seed-date-picker__twoMonthLabel"
  ],
  [
    "twoMonthNavigationButton",
    "seed-date-picker__twoMonthNavigationButton"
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
    "months",
    "seed-date-picker__months"
  ],
  [
    "month",
    "seed-date-picker__month"
  ],
  [
    "monthLabel",
    "seed-date-picker__monthLabel"
  ],
  [
    "grid",
    "seed-date-picker__grid"
  ],
  [
    "weekRow",
    "seed-date-picker__weekRow"
  ],
  [
    "dateCell",
    "seed-date-picker__dateCell"
  ],
  [
    "dateButton",
    "seed-date-picker__dateButton"
  ],
  [
    "dateContent",
    "seed-date-picker__dateContent"
  ],
  [
    "emptyCell",
    "seed-date-picker__emptyCell"
  ],
  [
    "continuousScroll",
    "seed-date-picker__continuousScroll"
  ],
  [
    "continuousContent",
    "seed-date-picker__continuousContent"
  ],
  [
    "continuousSpacer",
    "seed-date-picker__continuousSpacer"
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
  ],
  [
    "wheelView",
    "seed-date-picker__wheelView"
  ],
  [
    "yearColumn",
    "seed-date-picker__yearColumn"
  ],
  [
    "monthColumn",
    "seed-date-picker__monthColumn"
  ],
  [
    "liveRegion",
    "seed-date-picker__liveRegion"
  ]
];

const defaultVariant = {
  "visibleRange": "month"
};

const compoundVariants = [];

export const datePickerVariantMap = {
  "visibleRange": [
    "month",
    "twoMonths",
    "continuous",
    "week",
    "twoWeeks"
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