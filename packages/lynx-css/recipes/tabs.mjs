import './tabs.css';
import { createClassName, mergeVariants, splitVariantProps } from "./shared.mjs";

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
    "listContent",
    "seed-tabs__listContent"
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
  ],
  [
    "triggerLabel",
    "seed-tabs__triggerLabel"
  ]
];

const defaultVariant = {
  "triggerLayout": "fill",
  "contentLayout": "hug",
  "size": "small",
  "tone": "layer",
  "stickyList": false,
  "transitionEnabled": true,
  "extendSafeAreaX": false,
  "indicatorMeasured": true
};

const compoundVariants = [
  {
    "triggerLayout": "fill",
    "extendSafeAreaX": true
  },
  {
    "triggerLayout": "hug",
    "extendSafeAreaX": true
  },
  {
    "selected": false,
    "inCarousel": true
  }
];

export const tabsVariantMap = {
  "extendSafeAreaX": [
    true,
    false
  ],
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
  "transitionEnabled": [
    true,
    false
  ],
  "selected": [
    true,
    false
  ],
  "disabled": [
    true,
    false
  ],
  "inCarousel": [
    true,
    false
  ],
  "indicatorMeasured": [
    true,
    false
  ]
};

export const tabsVariantKeys = Object.keys(tabsVariantMap);

export function tabs(props) {
  return Object.fromEntries(
    tabsSlotNames.map(([slot, className]) => {
      return [
        slot,
        createClassName(className, mergeVariants(defaultVariant, props), compoundVariants),
      ];
    }),
  );
}

Object.assign(tabs, { splitVariantProps: (props) => splitVariantProps(props, tabsVariantMap) });

// @recipe(seed): tabs

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const tabsSeedTagSpec = {
  name: "Tablist",
  axes: ["layout", "size"],
  defaults: { size: "small" },
};
