import './popover.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const popoverSlotNames = [
  [
    "positioner",
    "seed-popover__positioner"
  ],
  [
    "content",
    "seed-popover__content"
  ],
  [
    "header",
    "seed-popover__header"
  ],
  [
    "body",
    "seed-popover__body"
  ],
  [
    "footer",
    "seed-popover__footer"
  ],
  [
    "title",
    "seed-popover__title"
  ],
  [
    "description",
    "seed-popover__description"
  ],
  [
    "closeButton",
    "seed-popover__closeButton"
  ]
];

const defaultVariant = {};

const compoundVariants = [];

export const popoverVariantMap = {};

export const popoverVariantKeys = Object.keys(popoverVariantMap);

const popoverCache = new Map();

export function popover(props) {
  const key = getVariantKey(props, popoverVariantMap);
  const cached = key === undefined ? undefined : popoverCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      popoverSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) popoverCache.set(key, result);
  return result;
}

Object.assign(popover, { splitVariantProps: (props) => splitVariantProps(props, popoverVariantMap) });

// @recipe(seed): popover