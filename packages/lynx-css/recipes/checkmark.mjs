import './checkmark.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const checkmarkSlotNames = [
  [
    "root",
    "seed-checkmark__root"
  ],
  [
    "background",
    "seed-checkmark__background"
  ],
  [
    "selectedBackground",
    "seed-checkmark__selectedBackground"
  ],
  [
    "icon",
    "seed-checkmark__icon"
  ]
];

const defaultVariant = {
  "variant": "square",
  "tone": "brand",
  "size": "medium",
  "checked": false,
  "disabled": false,
  "indeterminate": false
};

const compoundVariants = [
  {
    "variant": "square",
    "size": "medium"
  },
  {
    "variant": "square",
    "size": "large"
  },
  {
    "variant": "ghost",
    "size": "medium"
  },
  {
    "variant": "ghost",
    "size": "large"
  },
  {
    "variant": "square",
    "checked": false,
    "indeterminate": false
  },
  {
    "variant": "square",
    "checked": true,
    "disabled": false
  },
  {
    "variant": "square",
    "indeterminate": true,
    "disabled": false
  },
  {
    "variant": "square",
    "tone": "brand",
    "checked": true,
    "disabled": false
  },
  {
    "variant": "square",
    "tone": "neutral",
    "checked": true,
    "disabled": false
  },
  {
    "variant": "square",
    "tone": "brand",
    "indeterminate": true,
    "disabled": false
  },
  {
    "variant": "square",
    "tone": "neutral",
    "indeterminate": true,
    "disabled": false
  },
  {
    "variant": "square",
    "disabled": true
  },
  {
    "variant": "square",
    "checked": true,
    "disabled": true
  },
  {
    "variant": "square",
    "indeterminate": true,
    "disabled": true
  },
  {
    "variant": "ghost",
    "tone": "brand"
  },
  {
    "variant": "ghost",
    "tone": "neutral"
  },
  {
    "variant": "ghost",
    "tone": "brand",
    "checked": true,
    "disabled": false
  },
  {
    "variant": "ghost",
    "tone": "neutral",
    "checked": true,
    "disabled": false
  },
  {
    "variant": "ghost",
    "tone": "brand",
    "indeterminate": true,
    "disabled": false
  },
  {
    "variant": "ghost",
    "tone": "neutral",
    "indeterminate": true,
    "disabled": false
  },
  {
    "variant": "ghost",
    "disabled": true
  },
  {
    "variant": "ghost",
    "checked": true,
    "disabled": true
  },
  {
    "variant": "ghost",
    "indeterminate": true,
    "disabled": true
  }
];

export const checkmarkVariantMap = {
  "variant": [
    "square",
    "ghost"
  ],
  "tone": [
    "brand",
    "neutral"
  ],
  "size": [
    "medium",
    "large"
  ],
  "checked": [
    true,
    false
  ],
  "disabled": [
    true,
    false
  ],
  "indeterminate": [
    true,
    false
  ]
};

export const checkmarkVariantKeys = Object.keys(checkmarkVariantMap);

const checkmarkCache = new Map();

export function checkmark(props) {
  const key = getVariantKey(props, checkmarkVariantMap);
  const cached = key === undefined ? undefined : checkmarkCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      checkmarkSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) checkmarkCache.set(key, result);
  return result;
}

Object.assign(checkmark, { splitVariantProps: (props) => splitVariantProps(props, checkmarkVariantMap) });

// @recipe(seed): checkmark

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const checkmarkSeedTagSpec = {
  name: "Checkmark",
  axes: ["variant", "tone", "size"],
  defaults: { variant: "square", tone: "brand", size: "medium" },
};
