import './pull-to-refresh.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const pullToRefreshSlotNames = [
  [
    "root",
    "seed-pull-to-refresh__root"
  ],
  [
    "indicator",
    "seed-pull-to-refresh__indicator"
  ]
];

const defaultVariant = {};

const compoundVariants = [];

export const pullToRefreshVariantMap = {};

export const pullToRefreshVariantKeys = Object.keys(pullToRefreshVariantMap);

const pullToRefreshCache = new Map();

export function pullToRefresh(props) {
  const key = getVariantKey(props, pullToRefreshVariantMap);
  const cached = key === undefined ? undefined : pullToRefreshCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      pullToRefreshSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) pullToRefreshCache.set(key, result);
  return result;
}

Object.assign(pullToRefresh, { splitVariantProps: (props) => splitVariantProps(props, pullToRefreshVariantMap) });

// @recipe(seed): pull-to-refresh