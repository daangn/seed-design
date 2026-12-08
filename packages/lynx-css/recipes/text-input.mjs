import './text-input.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const textInputSlotNames = [
  [
    "root",
    "seed-text-input__root"
  ],
  [
    "baseStroke",
    "seed-text-input__baseStroke"
  ],
  [
    "stroke",
    "seed-text-input__stroke"
  ],
  [
    "value",
    "seed-text-input__value"
  ],
  [
    "textareaRoot",
    "seed-text-input__textareaRoot"
  ],
  [
    "textareaAutoresizeRoot",
    "seed-text-input__textareaAutoresizeRoot"
  ],
  [
    "textareaValue",
    "seed-text-input__textareaValue"
  ],
  [
    "textareaFixed",
    "seed-text-input__textareaFixed"
  ],
  [
    "textareaNativeAutoresize",
    "seed-text-input__textareaNativeAutoresize"
  ],
  [
    "textareaAndroidAutoresize",
    "seed-text-input__textareaAndroidAutoresize"
  ],
  [
    "prefixText",
    "seed-text-input__prefixText"
  ],
  [
    "prefixIcon",
    "seed-text-input__prefixIcon"
  ],
  [
    "suffixText",
    "seed-text-input__suffixText"
  ],
  [
    "suffixIcon",
    "seed-text-input__suffixIcon"
  ]
];

const defaultVariant = {
  "variant": "outline",
  "size": "large",
  "focused": false,
  "invalid": false,
  "readOnly": false,
  "disabled": false
};

const compoundVariants = [
  {
    "variant": "outline",
    "size": "large"
  },
  {
    "variant": "outline",
    "size": "medium"
  },
  {
    "variant": "underline",
    "size": "large"
  },
  {
    "variant": "underline",
    "size": "medium"
  },
  {
    "variant": "outline",
    "readOnly": true,
    "disabled": false
  },
  {
    "variant": "underline",
    "readOnly": true,
    "disabled": false
  },
  {
    "variant": "outline",
    "disabled": true
  }
];

export const textInputVariantMap = {
  "variant": [
    "outline",
    "underline"
  ],
  "size": [
    "large",
    "medium"
  ],
  "focused": [
    true,
    false
  ],
  "invalid": [
    true,
    false
  ],
  "readOnly": [
    true,
    false
  ],
  "disabled": [
    true,
    false
  ]
};

export const textInputVariantKeys = Object.keys(textInputVariantMap);

const textInputCache = new Map();

export function textInput(props) {
  const key = getVariantKey(props, textInputVariantMap);
  const cached = key === undefined ? undefined : textInputCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      textInputSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) textInputCache.set(key, result);
  return result;
}

Object.assign(textInput, { splitVariantProps: (props) => splitVariantProps(props, textInputVariantMap) });

// @recipe(seed): text-input

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const textInputSeedTagSpec = {
  name: "TextInput",
  axes: ["variant", "size", "type"],
  defaults: { variant: "outline", size: "large" },
};
