import './select-box.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const selectBoxSlotNames = [
  [
    "root",
    "seed-select-box__root"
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
  ]
];

const defaultVariant = {
  "layout": "horizontal"
};

const compoundVariants = [];

export const selectBoxVariantMap = {
  "layout": [
    "horizontal",
    "vertical"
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