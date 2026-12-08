import './article.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const defaultVariant = {};

const compoundVariants = [];

export const articleVariantMap = {};

export const articleVariantKeys = Object.keys(articleVariantMap);

const articleCache = new Map();

export function article(props) {
  const key = getVariantKey(props, articleVariantMap);
  const cached = key === undefined ? undefined : articleCache.get(key);
  if (cached !== undefined) return cached;

  const result = createClassName(
    "seed-article",
    mergeVariants(defaultVariant, props),
    compoundVariants,
  );
  if (key !== undefined) articleCache.set(key, result);
  return result;
}

Object.assign(article, { splitVariantProps: (props) => splitVariantProps(props, articleVariantMap) });

// @recipe(seed): article