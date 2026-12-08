import './contextual-floating-button.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const contextualFloatingButtonSlotNames = [
  [
    "root",
    "seed-contextual-floating-button__root"
  ],
  [
    "content",
    "seed-contextual-floating-button__content"
  ],
  [
    "text",
    "seed-contextual-floating-button__text"
  ],
  [
    "prefixIcon",
    "seed-contextual-floating-button__prefixIcon"
  ],
  [
    "icon",
    "seed-contextual-floating-button__icon"
  ],
  [
    "loadingIndicator",
    "seed-contextual-floating-button__loadingIndicator"
  ]
];

const defaultVariant = {
  "variant": "solid",
  "layout": "withText",
  "pressed": false,
  "disabled": false,
  "loading": false
};

const compoundVariants = [
  {
    "variant": "solid",
    "disabled": false,
    "loading": false
  },
  {
    "variant": "layer",
    "disabled": false,
    "loading": false
  },
  {
    "variant": "solid",
    "pressed": true
  },
  {
    "variant": "layer",
    "pressed": true
  },
  {
    "variant": "solid",
    "disabled": true
  },
  {
    "variant": "layer",
    "disabled": true
  },
  {
    "variant": "solid",
    "loading": true
  },
  {
    "variant": "layer",
    "loading": true
  }
];

export const contextualFloatingButtonVariantMap = {
  "variant": [
    "solid",
    "layer"
  ],
  "layout": [
    "withText",
    "iconOnly"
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

export const contextualFloatingButtonVariantKeys = Object.keys(contextualFloatingButtonVariantMap);

const contextualFloatingButtonCache = new Map();

export function contextualFloatingButton(props) {
  const key = getVariantKey(props, contextualFloatingButtonVariantMap);
  const cached = key === undefined ? undefined : contextualFloatingButtonCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      contextualFloatingButtonSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) contextualFloatingButtonCache.set(key, result);
  return result;
}

Object.assign(contextualFloatingButton, { splitVariantProps: (props) => splitVariantProps(props, contextualFloatingButtonVariantMap) });

// @recipe(seed): contextual-floating-button

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const contextualFloatingButtonSeedTagSpec = {
  name: "ContextualFloatingButton",
  axes: ["variant", "layout"],
  defaults: { variant: "solid", layout: "withText" },
};
