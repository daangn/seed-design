import './search-input.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const searchInputSlotNames = [
  [
    "root",
    "seed-search-input__root"
  ],
  [
    "value",
    "seed-search-input__value"
  ],
  [
    "clearButton",
    "seed-search-input__clearButton"
  ],
  [
    "clearButtonIcon",
    "seed-search-input__clearButtonIcon"
  ]
];

const defaultVariant = {};

const compoundVariants = [];

export const searchInputVariantMap = {};

export const searchInputVariantKeys = Object.keys(searchInputVariantMap);

const searchInputCache = new Map();

export function searchInput(props) {
  const key = getVariantKey(props, searchInputVariantMap);
  const cached = key === undefined ? undefined : searchInputCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      searchInputSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) searchInputCache.set(key, result);
  return result;
}

Object.assign(searchInput, { splitVariantProps: (props) => splitVariantProps(props, searchInputVariantMap) });

// @recipe(seed): search-input

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const searchInputSeedTagSpec = {
  name: "SearchInput",
  axes: [],
  defaults: {},
};
