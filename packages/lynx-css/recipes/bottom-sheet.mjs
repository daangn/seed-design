import './bottom-sheet.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const bottomSheetSlotNames = [
  [
    "positioner",
    "seed-bottom-sheet__positioner"
  ],
  [
    "backdrop",
    "seed-bottom-sheet__backdrop"
  ],
  [
    "content",
    "seed-bottom-sheet__content"
  ],
  [
    "header",
    "seed-bottom-sheet__header"
  ],
  [
    "body",
    "seed-bottom-sheet__body"
  ],
  [
    "scrollArea",
    "seed-bottom-sheet__scrollArea"
  ],
  [
    "scrollContent",
    "seed-bottom-sheet__scrollContent"
  ],
  [
    "footer",
    "seed-bottom-sheet__footer"
  ],
  [
    "title",
    "seed-bottom-sheet__title"
  ],
  [
    "description",
    "seed-bottom-sheet__description"
  ],
  [
    "closeButton",
    "seed-bottom-sheet__closeButton"
  ],
  [
    "closeButtonIcon",
    "seed-bottom-sheet__closeButtonIcon"
  ]
];

const defaultVariant = {
  "headerAlign": "left",
  "skipAnimation": false,
  "closeButton": false
};

const compoundVariants = [
  {
    "headerAlign": "left",
    "closeButton": true
  },
  {
    "headerAlign": "center",
    "closeButton": true
  }
];

export const bottomSheetVariantMap = {
  "headerAlign": [
    "left",
    "center"
  ],
  "skipAnimation": [
    true,
    false
  ],
  "closeButton": [
    true,
    false
  ]
};

export const bottomSheetVariantKeys = Object.keys(bottomSheetVariantMap);

const bottomSheetCache = new Map();

export function bottomSheet(props) {
  const key = getVariantKey(props, bottomSheetVariantMap);
  const cached = key === undefined ? undefined : bottomSheetCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      bottomSheetSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) bottomSheetCache.set(key, result);
  return result;
}

Object.assign(bottomSheet, { splitVariantProps: (props) => splitVariantProps(props, bottomSheetVariantMap) });

// @recipe(seed): bottom-sheet

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const bottomSheetSeedTagSpec = {
  name: "BottomSheet",
  axes: ["headerAlignment", "closeButton"],
  defaults: { closeButton: false },
};
