import './bottom-sheet-handle.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const bottomSheetHandleSlotNames = [
  [
    "root",
    "seed-bottom-sheet-handle__root"
  ],
  [
    "touchArea",
    "seed-bottom-sheet-handle__touchArea"
  ]
];

const defaultVariant = {};

const compoundVariants = [];

export const bottomSheetHandleVariantMap = {};

export const bottomSheetHandleVariantKeys = Object.keys(bottomSheetHandleVariantMap);

const bottomSheetHandleCache = new Map();

export function bottomSheetHandle(props) {
  const key = getVariantKey(props, bottomSheetHandleVariantMap);
  const cached = key === undefined ? undefined : bottomSheetHandleCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      bottomSheetHandleSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) bottomSheetHandleCache.set(key, result);
  return result;
}

Object.assign(bottomSheetHandle, { splitVariantProps: (props) => splitVariantProps(props, bottomSheetHandleVariantMap) });

// @recipe(seed): bottom-sheet-handle