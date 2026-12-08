import './input-button.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const inputButtonSlotNames = [
  [
    "root",
    "seed-input-button__root"
  ],
  [
    "value",
    "seed-input-button__value"
  ],
  [
    "placeholder",
    "seed-input-button__placeholder"
  ],
  [
    "button",
    "seed-input-button__button"
  ],
  [
    "prefixText",
    "seed-input-button__prefixText"
  ],
  [
    "prefixIcon",
    "seed-input-button__prefixIcon"
  ],
  [
    "suffixText",
    "seed-input-button__suffixText"
  ],
  [
    "suffixIcon",
    "seed-input-button__suffixIcon"
  ],
  [
    "clearButton",
    "seed-input-button__clearButton"
  ]
];

const defaultVariant = {
  "size": "large"
};

const compoundVariants = [];

export const inputButtonVariantMap = {
  "size": [
    "large",
    "medium",
    "responsive"
  ]
};

export const inputButtonVariantKeys = Object.keys(inputButtonVariantMap);

const inputButtonCache = new Map();

export function inputButton(props) {
  const key = getVariantKey(props, inputButtonVariantMap);
  const cached = key === undefined ? undefined : inputButtonCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      inputButtonSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) inputButtonCache.set(key, result);
  return result;
}

Object.assign(inputButton, { splitVariantProps: (props) => splitVariantProps(props, inputButtonVariantMap) });

// @recipe(seed): input-button