import './action-button.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const actionButtonSlotNames = [
  [
    "root",
    "seed-action-button__root"
  ],
  [
    "content",
    "seed-action-button__content"
  ],
  [
    "text",
    "seed-action-button__text"
  ],
  [
    "prefixIcon",
    "seed-action-button__prefixIcon"
  ],
  [
    "suffixIcon",
    "seed-action-button__suffixIcon"
  ],
  [
    "icon",
    "seed-action-button__icon"
  ],
  [
    "loadingIndicator",
    "seed-action-button__loadingIndicator"
  ]
];

const defaultVariant = {
  "variant": "brandSolid",
  "size": "medium",
  "layout": "withText",
  "pressed": false,
  "disabled": false,
  "loading": false
};

const compoundVariants = [
  {
    "size": "xsmall",
    "layout": "withText"
  },
  {
    "size": "xsmall",
    "layout": "iconOnly"
  },
  {
    "size": "small",
    "layout": "withText"
  },
  {
    "size": "small",
    "layout": "iconOnly"
  },
  {
    "size": "medium",
    "layout": "withText"
  },
  {
    "size": "medium",
    "layout": "iconOnly"
  },
  {
    "size": "large",
    "layout": "withText"
  },
  {
    "size": "large",
    "layout": "iconOnly"
  },
  {
    "variant": "brandSolid",
    "pressed": true
  },
  {
    "variant": "brandSolid",
    "disabled": false,
    "loading": false
  },
  {
    "variant": "neutralSolid",
    "pressed": true
  },
  {
    "variant": "neutralSolid",
    "disabled": false,
    "loading": false
  },
  {
    "variant": "neutralWeak",
    "pressed": true
  },
  {
    "variant": "neutralWeak",
    "disabled": false,
    "loading": false
  },
  {
    "variant": "criticalSolid",
    "pressed": true
  },
  {
    "variant": "criticalSolid",
    "disabled": false,
    "loading": false
  },
  {
    "variant": "brandOutline",
    "pressed": true
  },
  {
    "variant": "brandOutline",
    "disabled": false,
    "loading": false
  },
  {
    "variant": "neutralOutline",
    "pressed": true
  },
  {
    "variant": "neutralOutline",
    "disabled": false,
    "loading": false
  },
  {
    "variant": "ghost",
    "pressed": true
  },
  {
    "variant": "ghost",
    "disabled": false,
    "loading": false
  },
  {
    "variant": "brandSolid",
    "disabled": true
  },
  {
    "variant": "neutralSolid",
    "disabled": true
  },
  {
    "variant": "neutralWeak",
    "disabled": true
  },
  {
    "variant": "criticalSolid",
    "disabled": true
  },
  {
    "variant": "brandOutline",
    "disabled": true
  },
  {
    "variant": "neutralOutline",
    "disabled": true
  },
  {
    "variant": "ghost",
    "disabled": true
  },
  {
    "variant": "brandSolid",
    "loading": true
  },
  {
    "variant": "neutralSolid",
    "loading": true
  },
  {
    "variant": "neutralWeak",
    "loading": true
  },
  {
    "variant": "criticalSolid",
    "loading": true
  },
  {
    "variant": "brandOutline",
    "loading": true
  },
  {
    "variant": "neutralOutline",
    "loading": true
  },
  {
    "variant": "ghost",
    "loading": true
  }
];

export const actionButtonVariantMap = {
  "variant": [
    "brandSolid",
    "neutralSolid",
    "neutralWeak",
    "criticalSolid",
    "brandOutline",
    "neutralOutline",
    "ghost"
  ],
  "size": [
    "xsmall",
    "small",
    "medium",
    "large"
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

export const actionButtonVariantKeys = Object.keys(actionButtonVariantMap);

const actionButtonCache = new Map();

export function actionButton(props) {
  const key = getVariantKey(props, actionButtonVariantMap);
  const cached = key === undefined ? undefined : actionButtonCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      actionButtonSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) actionButtonCache.set(key, result);
  return result;
}

Object.assign(actionButton, { splitVariantProps: (props) => splitVariantProps(props, actionButtonVariantMap) });

// @recipe(seed): action-button

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const actionButtonSeedTagSpec = {
  name: "ActionButton",
  axes: ["variant", "size", "layout"],
  defaults: { variant: "brandSolid", size: "medium", layout: "withText" },
};
