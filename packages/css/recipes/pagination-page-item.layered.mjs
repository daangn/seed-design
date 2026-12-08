import './pagination-page-item.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {};

const compoundVariants = [];

export const paginationPageItemVariantMap = {};

export const paginationPageItemVariantKeys = Object.keys(paginationPageItemVariantMap);

const paginationPageItemCache = new Map();

export function paginationPageItem(props) {
  const key = getVariantKey(props, paginationPageItemVariantMap);
  const cached = key === undefined ? undefined : paginationPageItemCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-pagination-page-item",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) paginationPageItemCache.set(key, result);
  return result;
}

Object.assign(paginationPageItem, { splitVariantProps: (props) => splitVariantProps(props, paginationPageItemVariantMap) });

// @recipe(seed): pagination-page-item