import './attachment-input.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const attachmentInputSlotNames = [
  [
    "root",
    "seed-attachment-input__root"
  ],
  [
    "dropzone",
    "seed-attachment-input__dropzone"
  ],
  [
    "dropzoneLabel",
    "seed-attachment-input__dropzoneLabel"
  ],
  [
    "container",
    "seed-attachment-input__container"
  ],
  [
    "itemGroup",
    "seed-attachment-input__itemGroup"
  ]
];

const defaultVariant = {
  "extendSafeAreaX": false
};

const compoundVariants = [];

export const attachmentInputVariantMap = {
  "extendSafeAreaX": [
    true,
    false
  ]
};

export const attachmentInputVariantKeys = Object.keys(attachmentInputVariantMap);

const attachmentInputCache = new Map();

export function attachmentInput(props) {
  const key = getVariantKey(props, attachmentInputVariantMap);
  const cached = key === undefined ? undefined : attachmentInputCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      attachmentInputSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) attachmentInputCache.set(key, result);
  return result;
}

Object.assign(attachmentInput, { splitVariantProps: (props) => splitVariantProps(props, attachmentInputVariantMap) });

// @recipe(seed): attachment-input