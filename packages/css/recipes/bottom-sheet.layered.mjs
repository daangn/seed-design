import './bottom-sheet.layered.css';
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
  ]
];

const defaultVariant = {
  "headerAlign": "left",
  "skipAnimation": false
};

const compoundVariants = [];

export const bottomSheetVariantMap = {
  "headerAlign": [
    "left",
    "center"
  ],
  "skipAnimation": [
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