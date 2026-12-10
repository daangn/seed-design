import './reaction-button.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const reactionButtonSlotNames = [
  [
    "root",
    "seed-reaction-button__root"
  ],
  [
    "content",
    "seed-reaction-button__content"
  ],
  [
    "label",
    "seed-reaction-button__label"
  ],
  [
    "count",
    "seed-reaction-button__count"
  ],
  [
    "prefixIcon",
    "seed-reaction-button__prefixIcon"
  ],
  [
    "loadingIndicator",
    "seed-reaction-button__loadingIndicator"
  ]
];

const defaultVariant = {
  "size": "small",
  "selected": false,
  "pressed": false,
  "disabled": false,
  "loading": false
};

const compoundVariants = [
  {
    "selected": false,
    "pressed": true,
    "disabled": false,
    "loading": false
  },
  {
    "selected": true,
    "pressed": true,
    "disabled": false,
    "loading": false
  },
  {
    "selected": true,
    "loading": true
  }
];

export const reactionButtonVariantMap = {
  "size": [
    "xsmall",
    "small"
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
  "loading": [
    true,
    false
  ]
};

export const reactionButtonVariantKeys = Object.keys(reactionButtonVariantMap);

const reactionButtonCache = new Map();

export function reactionButton(props) {
  const key = getVariantKey(props, reactionButtonVariantMap);
  const cached = key === undefined ? undefined : reactionButtonCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      reactionButtonSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) reactionButtonCache.set(key, result);
  return result;
}

Object.assign(reactionButton, { splitVariantProps: (props) => splitVariantProps(props, reactionButtonVariantMap) });

// @recipe(seed): reaction-button

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const reactionButtonSeedTagSpec = {
  name: "ReactionButton",
  axes: ["size"],
  defaults: { size: "small" },
};
