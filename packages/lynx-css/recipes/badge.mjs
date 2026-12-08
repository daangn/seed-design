import './badge.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const badgeSlotNames = [
  [
    "root",
    "seed-badge__root"
  ],
  [
    "prefix",
    "seed-badge__prefix"
  ],
  [
    "label",
    "seed-badge__label"
  ],
  [
    "action",
    "seed-badge__action"
  ]
];

const defaultVariant = {
  "size": "medium",
  "variant": "solid",
  "tone": "neutral"
};

const compoundVariants = [
  {
    "tone": "neutral",
    "variant": "weak"
  },
  {
    "tone": "neutral",
    "variant": "solid"
  },
  {
    "tone": "neutral",
    "variant": "outline"
  },
  {
    "tone": "brand",
    "variant": "weak"
  },
  {
    "tone": "brand",
    "variant": "solid"
  },
  {
    "tone": "brand",
    "variant": "outline"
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
    "tone": "informative",
    "variant": "outline"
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
    "tone": "positive",
    "variant": "outline"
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
    "tone": "warning",
    "variant": "outline"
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
    "tone": "critical",
    "variant": "outline"
  }
];

export const badgeVariantMap = {
  "size": [
    "medium",
    "large"
  ],
  "variant": [
    "weak",
    "solid",
    "outline"
  ],
  "tone": [
    "neutral",
    "brand",
    "informative",
    "positive",
    "warning",
    "critical"
  ]
};

export const badgeVariantKeys = Object.keys(badgeVariantMap);

const badgeCache = new Map();

export function badge(props) {
  const key = getVariantKey(props, badgeVariantMap);
  const cached = key === undefined ? undefined : badgeCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      badgeSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) badgeCache.set(key, result);
  return result;
}

Object.assign(badge, { splitVariantProps: (props) => splitVariantProps(props, badgeVariantMap) });

// @recipe(seed): badge

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const badgeSeedTagSpec = {
  name: "Badge",
  axes: ["size", "variant", "tone"],
  defaults: { size: "medium", variant: "solid", tone: "neutral" },
};
