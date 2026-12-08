import './slider-marker.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {
  "align": "center"
};

const compoundVariants = [];

export const sliderMarkerVariantMap = {
  "align": [
    "start",
    "center",
    "end"
  ]
};

export const sliderMarkerVariantKeys = Object.keys(sliderMarkerVariantMap);

const sliderMarkerCache = new Map();

export function sliderMarker(props) {
  const key = getVariantKey(props, sliderMarkerVariantMap);
  const cached = key === undefined ? undefined : sliderMarkerCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-slider-marker",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) sliderMarkerCache.set(key, result);
  return result;
}

Object.assign(sliderMarker, { splitVariantProps: (props) => splitVariantProps(props, sliderMarkerVariantMap) });

// @recipe(seed): slider-marker