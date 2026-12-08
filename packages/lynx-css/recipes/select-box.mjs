import './select-box.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const selectBoxSlotNames = [
  [
    "interactionRoot",
    "seed-select-box__interactionRoot"
  ],
  [
    "root",
    "seed-select-box__root"
  ],
  [
    "scaleContent",
    "seed-select-box__scaleContent"
  ],
  [
    "selectedStroke",
    "seed-select-box__selectedStroke"
  ],
  [
    "trigger",
    "seed-select-box__trigger"
  ],
  [
    "content",
    "seed-select-box__content"
  ],
  [
    "prefixIcon",
    "seed-select-box__prefixIcon"
  ],
  [
    "body",
    "seed-select-box__body"
  ],
  [
    "label",
    "seed-select-box__label"
  ],
  [
    "description",
    "seed-select-box__description"
  ],
  [
    "footer",
    "seed-select-box__footer"
  ],
  [
    "footerInner",
    "seed-select-box__footerInner"
  ]
];

const defaultVariant = {
  "layout": "horizontal",
  "selected": false,
  "pressed": false,
  "disabled": false,
  "footerOpen": false
};

const compoundVariants = [
  {
    "selected": true,
    "disabled": true
  },
  {
    "pressed": true,
    "disabled": true
  }
];

export const selectBoxVariantMap = {
  "layout": [
    "horizontal",
    "vertical"
  ],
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
  ],
  "footerOpen": [
    true,
    false
  ]
};

export const selectBoxVariantKeys = Object.keys(selectBoxVariantMap);

const selectBoxCache = new Map();

export function selectBox(props) {
  const key = getVariantKey(props, selectBoxVariantMap);
  const cached = key === undefined ? undefined : selectBoxCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      selectBoxSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) selectBoxCache.set(key, result);
  return result;
}

Object.assign(selectBox, { splitVariantProps: (props) => splitVariantProps(props, selectBoxVariantMap) });

// @recipe(seed): select-box

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const selectBoxSeedTagSpec = {
  name: "SelectBox",
  axes: ["layout"],
  defaults: { layout: "horizontal" },
};
