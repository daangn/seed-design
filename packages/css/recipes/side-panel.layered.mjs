import './side-panel.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const sidePanelSlotNames = [
  [
    "positioner",
    "seed-side-panel__positioner"
  ],
  [
    "backdrop",
    "seed-side-panel__backdrop"
  ],
  [
    "content",
    "seed-side-panel__content"
  ],
  [
    "header",
    "seed-side-panel__header"
  ],
  [
    "body",
    "seed-side-panel__body"
  ],
  [
    "footer",
    "seed-side-panel__footer"
  ],
  [
    "title",
    "seed-side-panel__title"
  ],
  [
    "description",
    "seed-side-panel__description"
  ],
  [
    "closeButton",
    "seed-side-panel__closeButton"
  ]
];

const defaultVariant = {
  "size": "medium"
};

const compoundVariants = [];

export const sidePanelVariantMap = {
  "size": [
    "small",
    "medium",
    "large"
  ]
};

export const sidePanelVariantKeys = Object.keys(sidePanelVariantMap);

const sidePanelCache = new Map();

export function sidePanel(props) {
  const key = getVariantKey(props, sidePanelVariantMap);
  const cached = key === undefined ? undefined : sidePanelCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      sidePanelSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) sidePanelCache.set(key, result);
  return result;
}

Object.assign(sidePanel, { splitVariantProps: (props) => splitVariantProps(props, sidePanelVariantMap) });

// @recipe(seed): side-panel