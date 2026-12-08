import './accordion.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const accordionSlotNames = [
  [
    "root",
    "seed-accordion__root"
  ],
  [
    "item",
    "seed-accordion__item"
  ],
  [
    "header",
    "seed-accordion__header"
  ],
  [
    "trigger",
    "seed-accordion__trigger"
  ],
  [
    "triggerContent",
    "seed-accordion__triggerContent"
  ],
  [
    "pressedOverlay",
    "seed-accordion__pressedOverlay"
  ],
  [
    "prefix",
    "seed-accordion__prefix"
  ],
  [
    "body",
    "seed-accordion__body"
  ],
  [
    "title",
    "seed-accordion__title"
  ],
  [
    "description",
    "seed-accordion__description"
  ],
  [
    "suffixIcon",
    "seed-accordion__suffixIcon"
  ],
  [
    "content",
    "seed-accordion__content"
  ],
  [
    "contentInner",
    "seed-accordion__contentInner"
  ],
  [
    "divider",
    "seed-accordion__divider"
  ]
];

const defaultVariant = {
  "variant": "inline",
  "size": "medium",
  "open": false,
  "pressed": false,
  "disabled": false
};

const compoundVariants = [
  {
    "variant": "separated",
    "size": "medium"
  },
  {
    "variant": "separated",
    "size": "large"
  }
];

export const accordionVariantMap = {
  "variant": [
    "inline",
    "separated"
  ],
  "size": [
    "medium",
    "large"
  ],
  "open": [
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
  ]
};

export const accordionVariantKeys = Object.keys(accordionVariantMap);

const accordionCache = new Map();

export function accordion(props) {
  const key = getVariantKey(props, accordionVariantMap);
  const cached = key === undefined ? undefined : accordionCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      accordionSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) accordionCache.set(key, result);
  return result;
}

Object.assign(accordion, { splitVariantProps: (props) => splitVariantProps(props, accordionVariantMap) });

// @recipe(seed): accordion

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const accordionSeedTagSpec = {
  name: "Accordion",
  axes: ["variant", "size"],
  defaults: { variant: "inline", size: "medium" },
};
