import './scroll-fog.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {
  "hideScrollBar": false
};

const compoundVariants = [];

export const scrollFogVariantMap = {
  "hideScrollBar": [
    true
  ]
};

export const scrollFogVariantKeys = Object.keys(scrollFogVariantMap);

const scrollFogCache = new Map();

export function scrollFog(props) {
  const key = getVariantKey(props, scrollFogVariantMap);
  const cached = key === undefined ? undefined : scrollFogCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-scroll-fog",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) scrollFogCache.set(key, result);
  return result;
}

Object.assign(scrollFog, { splitVariantProps: (props) => splitVariantProps(props, scrollFogVariantMap) });

// @recipe(seed): scroll-fog