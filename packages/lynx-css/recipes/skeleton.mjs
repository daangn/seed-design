import './skeleton.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const skeletonSlotNames = [
  [
    "root",
    "seed-skeleton__root"
  ],
  [
    "shimmer",
    "seed-skeleton__shimmer"
  ]
];

const defaultVariant = {
  "radius": 8,
  "tone": "neutral"
};

const compoundVariants = [];

export const skeletonVariantMap = {
  "radius": [
    "0",
    "8",
    "16",
    "full"
  ],
  "tone": [
    "neutral",
    "magic"
  ]
};

export const skeletonVariantKeys = Object.keys(skeletonVariantMap);

const skeletonCache = new Map();

export function skeleton(props) {
  const key = getVariantKey(props, skeletonVariantMap);
  const cached = key === undefined ? undefined : skeletonCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      skeletonSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) skeletonCache.set(key, result);
  return result;
}

Object.assign(skeleton, { splitVariantProps: (props) => splitVariantProps(props, skeletonVariantMap) });

// @recipe(seed): skeleton

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const skeletonSeedTagSpec = {
  name: "Skeleton",
  axes: ["radius", "tone"],
  defaults: { radius: 8, tone: "neutral" },
};
