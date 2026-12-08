import './scroll-fog.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const scrollFogSlotNames = [
  [
    "root",
    "seed-scroll-fog__root"
  ],
  [
    "topMask",
    "seed-scroll-fog__topMask"
  ],
  [
    "bottomMask",
    "seed-scroll-fog__bottomMask"
  ],
  [
    "leftMask",
    "seed-scroll-fog__leftMask"
  ],
  [
    "rightMask",
    "seed-scroll-fog__rightMask"
  ]
];

const defaultVariant = {
  "top": false,
  "bottom": false,
  "left": false,
  "right": false
};

const compoundVariants = [];

export const scrollFogVariantMap = {
  "top": [
    true,
    false
  ],
  "bottom": [
    true,
    false
  ],
  "left": [
    true,
    false
  ],
  "right": [
    true,
    false
  ]
};

export const scrollFogVariantKeys = Object.keys(scrollFogVariantMap);

const scrollFogCache = new Map();

export function scrollFog(props) {
  const key = getVariantKey(props, scrollFogVariantMap);
  const cached = key === undefined ? undefined : scrollFogCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      scrollFogSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) scrollFogCache.set(key, result);
  return result;
}

Object.assign(scrollFog, { splitVariantProps: (props) => splitVariantProps(props, scrollFogVariantMap) });

// @recipe(seed): scroll-fog

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const scrollFogSeedTagSpec = {
  name: "ScrollFog",
  axes: [],
  defaults: {},
};
