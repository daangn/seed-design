import './layout.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const layoutSlotNames = [
  [
    "root",
    "seed-layout__root"
  ],
  [
    "content",
    "seed-layout__content"
  ]
];

const defaultVariant = {
  "density": "medium"
};

const compoundVariants = [];

export const layoutVariantMap = {
  "density": [
    "low",
    "medium",
    "high"
  ]
};

export const layoutVariantKeys = Object.keys(layoutVariantMap);

const layoutCache = new Map();

export function layout(props) {
  const key = getVariantKey(props, layoutVariantMap);
  const cached = key === undefined ? undefined : layoutCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      layoutSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) layoutCache.set(key, result);
  return result;
}

Object.assign(layout, { splitVariantProps: (props) => splitVariantProps(props, layoutVariantMap) });

// @recipe(seed): layout