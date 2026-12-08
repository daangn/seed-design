import './contextual-floating-button.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {
  "variant": "solid",
  "layout": "withText"
};

const compoundVariants = [];

export const contextualFloatingButtonVariantMap = {
  "variant": [
    "solid",
    "layer"
  ],
  "layout": [
    "withText",
    "iconOnly"
  ]
};

export const contextualFloatingButtonVariantKeys = Object.keys(contextualFloatingButtonVariantMap);

const contextualFloatingButtonCache = new Map();

export function contextualFloatingButton(props) {
  const key = getVariantKey(props, contextualFloatingButtonVariantMap);
  const cached = key === undefined ? undefined : contextualFloatingButtonCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-contextual-floating-button",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) contextualFloatingButtonCache.set(key, result);
  return result;
}

Object.assign(contextualFloatingButton, { splitVariantProps: (props) => splitVariantProps(props, contextualFloatingButtonVariantMap) });

// @recipe(seed): contextual-floating-button