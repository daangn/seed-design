import './switchmark.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const switchmarkSlotNames = [
  [
    "root",
    "seed-switchmark__root"
  ],
  [
    "thumb",
    "seed-switchmark__thumb"
  ]
];

const defaultVariant = {
  "tone": "brand",
  "size": "32",
  "checked": false,
  "disabled": false
};

const compoundVariants = [
  {
    "tone": "brand",
    "checked": true
  },
  {
    "tone": "neutral",
    "checked": true,
    "disabled": false
  },
  {
    "tone": "neutral",
    "checked": true,
    "disabled": true
  },
  {
    "tone": "neutral",
    "disabled": true
  },
  {
    "size": "32",
    "checked": true
  },
  {
    "size": "24",
    "checked": true
  },
  {
    "size": "16",
    "checked": true
  }
];

export const switchmarkVariantMap = {
  "tone": [
    "neutral",
    "brand"
  ],
  "size": [
    "16",
    "24",
    "32"
  ],
  "checked": [
    true,
    false
  ],
  "disabled": [
    true,
    false
  ]
};

export const switchmarkVariantKeys = Object.keys(switchmarkVariantMap);

const switchmarkCache = new Map();

export function switchmark(props) {
  const key = getVariantKey(props, switchmarkVariantMap);
  const cached = key === undefined ? undefined : switchmarkCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      switchmarkSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) switchmarkCache.set(key, result);
  return result;
}

Object.assign(switchmark, { splitVariantProps: (props) => splitVariantProps(props, switchmarkVariantMap) });

// @recipe(seed): switchmark

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const switchmarkSeedTagSpec = {
  name: "Switchmark",
  axes: ["tone", "size"],
  defaults: { tone: "brand", size: "32" },
};
