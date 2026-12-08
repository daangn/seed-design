import './field-label.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const fieldLabelSlotNames = [
  [
    "root",
    "seed-field-label__root"
  ],
  [
    "indicatorText",
    "seed-field-label__indicatorText"
  ],
  [
    "indicatorIcon",
    "seed-field-label__indicatorIcon"
  ]
];

const defaultVariant = {
  "weight": "medium"
};

const compoundVariants = [];

export const fieldLabelVariantMap = {
  "weight": [
    "medium",
    "bold"
  ]
};

export const fieldLabelVariantKeys = Object.keys(fieldLabelVariantMap);

const fieldLabelCache = new Map();

export function fieldLabel(props) {
  const key = getVariantKey(props, fieldLabelVariantMap);
  const cached = key === undefined ? undefined : fieldLabelCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      fieldLabelSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) fieldLabelCache.set(key, result);
  return result;
}

Object.assign(fieldLabel, { splitVariantProps: (props) => splitVariantProps(props, fieldLabelVariantMap) });

// @recipe(seed): field-label