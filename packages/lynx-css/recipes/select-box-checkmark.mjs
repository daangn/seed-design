import './select-box-checkmark.css';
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

const defaultVariant = {
  "selected": false,
  "pressed": false,
  "disabled": false
};

const compoundVariants = [
  {
    "selected": true,
    "pressed": true,
    "disabled": false
  },
  {
    "selected": true,
    "disabled": true
  }
];

export const selectBoxCheckmarkVariantMap = {
  "selected": [
    true,
    false
  ],
  "pressed": [
    true,
    false
  ],
  "disabled": [
    true,
    false
  ]
};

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

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const selectBoxCheckmarkSeedTagSpec = {
  name: "SelectBoxCheckmark",
  axes: [],
  defaults: {},
};
