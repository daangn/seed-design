import './pagination-button.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {};

const compoundVariants = [];

export const paginationButtonVariantMap = {};

export const paginationButtonVariantKeys = Object.keys(paginationButtonVariantMap);

const paginationButtonCache = new Map();

export function paginationButton(props) {
  const key = getVariantKey(props, paginationButtonVariantMap);
  const cached = key === undefined ? undefined : paginationButtonCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-pagination-button",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) paginationButtonCache.set(key, result);
  return result;
}

Object.assign(paginationButton, { splitVariantProps: (props) => splitVariantProps(props, paginationButtonVariantMap) });

// @recipe(seed): pagination-button