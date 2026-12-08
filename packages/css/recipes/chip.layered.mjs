import './chip.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const chipSlotNames = [
  [
    "root",
    "seed-chip__root"
  ],
  [
    "label",
    "seed-chip__label"
  ],
  [
    "prefixIcon",
    "seed-chip__prefixIcon"
  ],
  [
    "suffixIcon",
    "seed-chip__suffixIcon"
  ],
  [
    "prefixAvatar",
    "seed-chip__prefixAvatar"
  ]
];

const defaultVariant = {
  "variant": "solid",
  "size": "medium",
  "layout": "withText"
};

const compoundVariants = [
  {
    "size": "small",
    "layout": "withText"
  },
  {
    "size": "medium",
    "layout": "withText"
  },
  {
    "size": "large",
    "layout": "withText"
  },
  {
    "size": "small",
    "layout": "iconOnly"
  },
  {
    "size": "medium",
    "layout": "iconOnly"
  },
  {
    "size": "large",
    "layout": "iconOnly"
  }
];

export const chipVariantMap = {
  "variant": [
    "solid",
    "outlineStrong",
    "outlineWeak"
  ],
  "size": [
    "large",
    "medium",
    "small"
  ],
  "layout": [
    "iconOnly",
    "withText"
  ]
};

export const chipVariantKeys = Object.keys(chipVariantMap);

const chipCache = new Map();

export function chip(props) {
  const key = getVariantKey(props, chipVariantMap);
  const cached = key === undefined ? undefined : chipCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      chipSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) chipCache.set(key, result);
  return result;
}

Object.assign(chip, { splitVariantProps: (props) => splitVariantProps(props, chipVariantMap) });

// @recipe(seed): chip