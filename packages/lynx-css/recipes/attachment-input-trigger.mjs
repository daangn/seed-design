import './attachment-input-trigger.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const attachmentInputTriggerSlotNames = [
  [
    "root",
    "seed-attachment-input-trigger__root"
  ],
  [
    "icon",
    "seed-attachment-input-trigger__icon"
  ],
  [
    "itemCountArea",
    "seed-attachment-input-trigger__itemCountArea"
  ],
  [
    "itemCount",
    "seed-attachment-input-trigger__itemCount"
  ],
  [
    "maxItemCount",
    "seed-attachment-input-trigger__maxItemCount"
  ]
];

const defaultVariant = {
  "pressed": false,
  "disabled": false
};

const compoundVariants = [
  {
    "disabled": false,
    "pressed": true
  }
];

export const attachmentInputTriggerVariantMap = {
  "pressed": [
    true,
    false
  ],
  "disabled": [
    true,
    false
  ]
};

export const attachmentInputTriggerVariantKeys = Object.keys(attachmentInputTriggerVariantMap);

const attachmentInputTriggerCache = new Map();

export function attachmentInputTrigger(props) {
  const key = getVariantKey(props, attachmentInputTriggerVariantMap);
  const cached = key === undefined ? undefined : attachmentInputTriggerCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      attachmentInputTriggerSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) attachmentInputTriggerCache.set(key, result);
  return result;
}

Object.assign(attachmentInputTrigger, { splitVariantProps: (props) => splitVariantProps(props, attachmentInputTriggerVariantMap) });

// @recipe(seed): attachment-input-trigger

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const attachmentInputTriggerSeedTagSpec = {
  name: "AttachmentInputTrigger",
  axes: [],
  defaults: {},
};
