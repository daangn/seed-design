import './segmented-control.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const segmentedControlSlotNames = [
  [
    "root",
    "seed-segmented-control__root"
  ],
  [
    "indicator",
    "seed-segmented-control__indicator"
  ],
  [
    "item",
    "seed-segmented-control__item"
  ],
  [
    "itemContent",
    "seed-segmented-control__itemContent"
  ],
  [
    "itemMinWidth",
    "seed-segmented-control__itemMinWidth"
  ],
  [
    "itemBackground",
    "seed-segmented-control__itemBackground"
  ],
  [
    "itemSelectedBackground",
    "seed-segmented-control__itemSelectedBackground"
  ],
  [
    "label",
    "seed-segmented-control__label"
  ]
];

const defaultVariant = {
  "selected": false,
  "disabled": false,
  "pressed": false,
  "hasSelection": true,
  "transitionEnabled": true
};

const compoundVariants = [
  {
    "disabled": false,
    "pressed": true
  },
  {
    "selected": true,
    "disabled": true
  }
];

export const segmentedControlVariantMap = {
  "selected": [
    true,
    false
  ],
  "disabled": [
    true,
    false
  ],
  "pressed": [
    true,
    false
  ],
  "hasSelection": [
    true,
    false
  ],
  "transitionEnabled": [
    true,
    false
  ]
};

export const segmentedControlVariantKeys = Object.keys(segmentedControlVariantMap);

const segmentedControlCache = new Map();

export function segmentedControl(props) {
  const key = getVariantKey(props, segmentedControlVariantMap);
  const cached = key === undefined ? undefined : segmentedControlCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      segmentedControlSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) segmentedControlCache.set(key, result);
  return result;
}

Object.assign(segmentedControl, { splitVariantProps: (props) => splitVariantProps(props, segmentedControlVariantMap) });

// @recipe(seed): segmented-control

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const segmentedControlSeedTagSpec = {
  name: "SegmentedControl",
  axes: [],
  defaults: {},
};
