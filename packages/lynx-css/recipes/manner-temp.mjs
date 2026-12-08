import './manner-temp.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const mannerTempSlotNames = [
  [
    "root",
    "seed-manner-temp__root"
  ],
  [
    "label",
    "seed-manner-temp__label"
  ],
  [
    "emote",
    "seed-manner-temp__emote"
  ]
];

const defaultVariant = {
  "level": "l1"
};

const compoundVariants = [];

export const mannerTempVariantMap = {
  "level": [
    "l1",
    "l2",
    "l3",
    "l4",
    "l5",
    "l6",
    "l7",
    "l8",
    "l9",
    "l10"
  ]
};

export const mannerTempVariantKeys = Object.keys(mannerTempVariantMap);

const mannerTempCache = new Map();

export function mannerTemp(props) {
  const key = getVariantKey(props, mannerTempVariantMap);
  const cached = key === undefined ? undefined : mannerTempCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      mannerTempSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) mannerTempCache.set(key, result);
  return result;
}

Object.assign(mannerTemp, { splitVariantProps: (props) => splitVariantProps(props, mannerTempVariantMap) });

// @recipe(seed): manner-temp

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const mannerTempSeedTagSpec = {
  name: "MannerTemp",
  axes: ["level"],
  defaults: { level: "l1" },
};
