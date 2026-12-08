import './page-banner.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const pageBannerSlotNames = [
  [
    "root",
    "seed-page-banner__root"
  ],
  [
    "background",
    "seed-page-banner__background"
  ],
  [
    "content",
    "seed-page-banner__content"
  ],
  [
    "scaleContent",
    "seed-page-banner__scaleContent"
  ],
  [
    "body",
    "seed-page-banner__body"
  ],
  [
    "title",
    "seed-page-banner__title"
  ],
  [
    "description",
    "seed-page-banner__description"
  ],
  [
    "button",
    "seed-page-banner__button"
  ],
  [
    "closeButton",
    "seed-page-banner__closeButton"
  ],
  [
    "prefixIcon",
    "seed-page-banner__prefixIcon"
  ],
  [
    "suffixIcon",
    "seed-page-banner__suffixIcon"
  ],
  [
    "closeButtonIcon",
    "seed-page-banner__closeButtonIcon"
  ]
];

const defaultVariant = {
  "extendSafeAreaX": false,
  "tone": "neutral",
  "variant": "weak",
  "pressed": false,
  "closeButtonPressed": false,
  "interactive": false
};

const compoundVariants = [
  {
    "tone": "neutral",
    "variant": "weak",
    "interactive": true
  },
  {
    "tone": "neutral",
    "variant": "solid",
    "interactive": true
  },
  {
    "tone": "informative",
    "variant": "weak",
    "interactive": true
  },
  {
    "tone": "informative",
    "variant": "solid",
    "interactive": true
  },
  {
    "tone": "positive",
    "variant": "weak",
    "interactive": true
  },
  {
    "tone": "positive",
    "variant": "solid",
    "interactive": true
  },
  {
    "tone": "warning",
    "variant": "weak",
    "interactive": true
  },
  {
    "tone": "warning",
    "variant": "solid",
    "interactive": true
  },
  {
    "tone": "critical",
    "variant": "weak",
    "interactive": true
  },
  {
    "tone": "critical",
    "variant": "solid",
    "interactive": true
  },
  {
    "tone": "magic",
    "variant": "weak",
    "interactive": true
  },
  {
    "tone": "neutral",
    "variant": "weak"
  },
  {
    "tone": "neutral",
    "variant": "solid"
  },
  {
    "tone": "informative",
    "variant": "weak"
  },
  {
    "tone": "informative",
    "variant": "solid"
  },
  {
    "tone": "positive",
    "variant": "weak"
  },
  {
    "tone": "positive",
    "variant": "solid"
  },
  {
    "tone": "warning",
    "variant": "weak"
  },
  {
    "tone": "warning",
    "variant": "solid"
  },
  {
    "tone": "critical",
    "variant": "weak"
  },
  {
    "tone": "critical",
    "variant": "solid"
  },
  {
    "tone": "magic",
    "variant": "weak"
  },
  {
    "tone": "neutral",
    "variant": "weak",
    "pressed": true
  },
  {
    "tone": "neutral",
    "variant": "solid",
    "pressed": true
  },
  {
    "tone": "informative",
    "variant": "weak",
    "pressed": true
  },
  {
    "tone": "informative",
    "variant": "solid",
    "pressed": true
  },
  {
    "tone": "positive",
    "variant": "weak",
    "pressed": true
  },
  {
    "tone": "positive",
    "variant": "solid",
    "pressed": true
  },
  {
    "tone": "warning",
    "variant": "weak",
    "pressed": true
  },
  {
    "tone": "warning",
    "variant": "solid",
    "pressed": true
  },
  {
    "tone": "critical",
    "variant": "weak",
    "pressed": true
  },
  {
    "tone": "critical",
    "variant": "solid",
    "pressed": true
  },
  {
    "tone": "magic",
    "variant": "weak",
    "pressed": true
  },
  {
    "extendSafeAreaX": true
  },
  {
    "extendSafeAreaX": true,
    "interactive": true
  }
];

export const pageBannerVariantMap = {
  "extendSafeAreaX": [
    true,
    false
  ],
  "tone": [
    "neutral",
    "informative",
    "positive",
    "warning",
    "critical",
    "magic"
  ],
  "variant": [
    "weak",
    "solid"
  ],
  "pressed": [
    true,
    false
  ],
  "interactive": [
    true,
    false
  ],
  "closeButtonPressed": [
    true,
    false
  ]
};

export const pageBannerVariantKeys = Object.keys(pageBannerVariantMap);

const pageBannerCache = new Map();

export function pageBanner(props) {
  const key = getVariantKey(props, pageBannerVariantMap);
  const cached = key === undefined ? undefined : pageBannerCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      pageBannerSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) pageBannerCache.set(key, result);
  return result;
}

Object.assign(pageBanner, { splitVariantProps: (props) => splitVariantProps(props, pageBannerVariantMap) });

// @recipe(seed): page-banner

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const pageBannerSeedTagSpec = {
  name: "PageBanner",
  axes: ["tone", "variant"],
  defaults: { tone: "neutral", variant: "weak" },
};
