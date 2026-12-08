import './attachment-input-trigger.layered.css';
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

const defaultVariant = {};

const compoundVariants = [];

export const attachmentInputTriggerVariantMap = {};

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