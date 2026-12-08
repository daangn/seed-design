import './select-trigger.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const selectTriggerSlotNames = [
  [
    "root",
    "seed-select-trigger__root"
  ],
  [
    "value",
    "seed-select-trigger__value"
  ],
  [
    "placeholder",
    "seed-select-trigger__placeholder"
  ],
  [
    "prefixIcon",
    "seed-select-trigger__prefixIcon"
  ],
  [
    "suffixIcon",
    "seed-select-trigger__suffixIcon"
  ]
];

const defaultVariant = {
  "size": "large"
};

const compoundVariants = [];

export const selectTriggerVariantMap = {
  "size": [
    "large",
    "medium",
    "responsive"
  ]
};

export const selectTriggerVariantKeys = Object.keys(selectTriggerVariantMap);

const selectTriggerCache = new Map();

export function selectTrigger(props) {
  const key = getVariantKey(props, selectTriggerVariantMap);
  const cached = key === undefined ? undefined : selectTriggerCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      selectTriggerSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) selectTriggerCache.set(key, result);
  return result;
}

Object.assign(selectTrigger, { splitVariantProps: (props) => splitVariantProps(props, selectTriggerVariantMap) });

// @recipe(seed): select-trigger