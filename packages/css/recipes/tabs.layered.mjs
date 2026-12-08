import './tabs.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const tabsSlotNames = [
  [
    "root",
    "seed-tabs__root"
  ],
  [
    "list",
    "seed-tabs__list"
  ],
  [
    "carousel",
    "seed-tabs__carousel"
  ],
  [
    "carouselCamera",
    "seed-tabs__carouselCamera"
  ],
  [
    "content",
    "seed-tabs__content"
  ],
  [
    "indicator",
    "seed-tabs__indicator"
  ],
  [
    "trigger",
    "seed-tabs__trigger"
  ]
];

const defaultVariant = {
  "triggerLayout": "fill",
  "contentLayout": "hug",
  "size": "small",
  "tone": "layer",
  "stickyList": false,
  "extendSafeAreaX": false
};

const compoundVariants = [
  {
    "triggerLayout": "fill",
    "extendSafeAreaX": true
  },
  {
    "triggerLayout": "hug",
    "extendSafeAreaX": true
  }
];

export const tabsVariantMap = {
  "triggerLayout": [
    "fill",
    "hug"
  ],
  "contentLayout": [
    "fill",
    "hug"
  ],
  "size": [
    "small",
    "medium"
  ],
  "tone": [
    "layer",
    "transparent"
  ],
  "stickyList": [
    true,
    false
  ],
  "extendSafeAreaX": [
    true,
    false
  ]
};

export const tabsVariantKeys = Object.keys(tabsVariantMap);

const tabsCache = new Map();

export function tabs(props) {
  const key = getVariantKey(props, tabsVariantMap);
  const cached = key === undefined ? undefined : tabsCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      tabsSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) tabsCache.set(key, result);
  return result;
}

Object.assign(tabs, { splitVariantProps: (props) => splitVariantProps(props, tabsVariantMap) });

// @recipe(seed): tabs