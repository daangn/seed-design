import './select-box-checkmark.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const selectBoxCheckmarkSlotNames = [
  [
    "root",
    "seed-select-box-checkmark__root"
  ],
  [
    "icon",
    "seed-select-box-checkmark__icon"
  ]
];

const defaultVariant = {};

const compoundVariants = [];

export const selectBoxCheckmarkVariantMap = {};

export const selectBoxCheckmarkVariantKeys = Object.keys(selectBoxCheckmarkVariantMap);

const selectBoxCheckmarkCache = new Map();

export function selectBoxCheckmark(props) {
  const key = getVariantKey(props, selectBoxCheckmarkVariantMap);
  const cached = key === undefined ? undefined : selectBoxCheckmarkCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      selectBoxCheckmarkSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) selectBoxCheckmarkCache.set(key, result);
  return result;
}

Object.assign(selectBoxCheckmark, { splitVariantProps: (props) => splitVariantProps(props, selectBoxCheckmarkVariantMap) });

// @recipe(seed): select-box-checkmark