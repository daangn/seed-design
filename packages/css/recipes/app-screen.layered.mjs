import './app-screen.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const appScreenSlotNames = [
  [
    "root",
    "seed-app-screen__root"
  ],
  [
    "layer",
    "seed-app-screen__layer"
  ],
  [
    "dim",
    "seed-app-screen__dim"
  ],
  [
    "edge",
    "seed-app-screen__edge"
  ]
];

const defaultVariant = {
  "theme": "cupertino",
  "transitionStyle": "slideFromRightIOS",
  "layerOffsetTop": "appBar",
  "layerOffsetBottom": "none",
  "tone": "layer",
  "gradient": true
};

const compoundVariants = [
  {
    "tone": "transparent",
    "gradient": true
  },
  {
    "tone": "transparent",
    "gradient": true,
    "layerOffsetTop": "none"
  },
  {
    "tone": "transparent",
    "gradient": true,
    "layerOffsetTop": "safeArea"
  },
  {
    "tone": "transparent",
    "gradient": true,
    "layerOffsetTop": "appBar"
  }
];

export const appScreenVariantMap = {
  "theme": [
    "cupertino",
    "android"
  ],
  "transitionStyle": [
    "slideFromRightIOS",
    "fadeFromBottomAndroid",
    "fadeIn"
  ],
  "layerOffsetTop": [
    "none",
    "safeArea",
    "appBar"
  ],
  "layerOffsetBottom": [
    "none",
    "safeArea"
  ],
  "tone": [
    "layer",
    "transparent"
  ],
  "gradient": [
    true,
    false
  ]
};

export const appScreenVariantKeys = Object.keys(appScreenVariantMap);

const appScreenCache = new Map();

export function appScreen(props) {
  const key = getVariantKey(props, appScreenVariantMap);
  const cached = key === undefined ? undefined : appScreenCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      appScreenSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) appScreenCache.set(key, result);
  return result;
}

Object.assign(appScreen, { splitVariantProps: (props) => splitVariantProps(props, appScreenVariantMap) });

// @recipe(seed): app-screen