import './footer.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const footerSlotNames = [
  [
    "linkText",
    "seed-footer__linkText"
  ]
];

const defaultVariant = {
  "size": "medium"
};

const compoundVariants = [];

export const footerVariantMap = {
  "size": [
    "large",
    "medium"
  ]
};

export const footerVariantKeys = Object.keys(footerVariantMap);

const footerCache = new Map();

export function footer(props) {
  const key = getVariantKey(props, footerVariantMap);
  const cached = key === undefined ? undefined : footerCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      footerSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) footerCache.set(key, result);
  return result;
}

Object.assign(footer, { splitVariantProps: (props) => splitVariantProps(props, footerVariantMap) });

// @recipe(seed): footer