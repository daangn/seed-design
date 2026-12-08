import './app-bar.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const appBarSlotNames = [
  [
    "root",
    "seed-app-bar__root"
  ],
  [
    "background",
    "seed-app-bar__background"
  ],
  [
    "left",
    "seed-app-bar__left"
  ],
  [
    "right",
    "seed-app-bar__right"
  ],
  [
    "iconButton",
    "seed-app-bar__iconButton"
  ],
  [
    "icon",
    "seed-app-bar__icon"
  ],
  [
    "textButton",
    "seed-app-bar__textButton"
  ],
  [
    "textButtonLabel",
    "seed-app-bar__textButtonLabel"
  ],
  [
    "custom",
    "seed-app-bar__custom"
  ]
];

const defaultVariant = {
  "theme": "cupertino",
  "transitionStyle": "slideFromRightIOS",
  "tone": "layer"
};

const compoundVariants = [];

export const appBarVariantMap = {
  "theme": [
    "cupertino",
    "android"
  ],
  "transitionStyle": [
    "slideFromRightIOS",
    "fadeFromBottomAndroid",
    "fadeIn"
  ],
  "tone": [
    "layer",
    "transparent"
  ]
};

export const appBarVariantKeys = Object.keys(appBarVariantMap);

const appBarCache = new Map();

export function appBar(props) {
  const key = getVariantKey(props, appBarVariantMap);
  const cached = key === undefined ? undefined : appBarCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      appBarSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) appBarCache.set(key, result);
  return result;
}

Object.assign(appBar, { splitVariantProps: (props) => splitVariantProps(props, appBarVariantMap) });

// @recipe(seed): app-bar