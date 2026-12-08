import './switch.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const switchSlotNames = [
  [
    "root",
    "seed-switch__root"
  ],
  [
    "label",
    "seed-switch__label"
  ]
];

const defaultVariant = {
  "size": 32
};

const compoundVariants = [];

export const switchVariantMap = {
  "size": [
    "16",
    "24",
    "32"
  ]
};

export const switchVariantKeys = Object.keys(switchVariantMap);

const switchCache = new Map();

export function switchStyle(props) {
  const key = getVariantKey(props, switchVariantMap);
  const cached = key === undefined ? undefined : switchCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      switchSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) switchCache.set(key, result);
  return result;
}

Object.assign(switchStyle, { splitVariantProps: (props) => splitVariantProps(props, switchVariantMap) });

// @recipe(seed): switch