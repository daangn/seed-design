import './slider-tick.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {
  "weight": "thin"
};

const compoundVariants = [];

export const sliderTickVariantMap = {
  "weight": [
    "thin",
    "thick"
  ]
};

export const sliderTickVariantKeys = Object.keys(sliderTickVariantMap);

const sliderTickCache = new Map();

export function sliderTick(props) {
  const key = getVariantKey(props, sliderTickVariantMap);
  const cached = key === undefined ? undefined : sliderTickCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-slider-tick",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) sliderTickCache.set(key, result);
  return result;
}

Object.assign(sliderTick, { splitVariantProps: (props) => splitVariantProps(props, sliderTickVariantMap) });

// @recipe(seed): slider-tick