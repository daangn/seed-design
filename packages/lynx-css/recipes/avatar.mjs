import './avatar.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const avatarSlotNames = [
  [
    "root",
    "seed-avatar__root"
  ],
  [
    "imageContainer",
    "seed-avatar__imageContainer"
  ],
  [
    "pendingImageContainer",
    "seed-avatar__pendingImageContainer"
  ],
  [
    "image",
    "seed-avatar__image"
  ],
  [
    "pendingImage",
    "seed-avatar__pendingImage"
  ],
  [
    "fallback",
    "seed-avatar__fallback"
  ],
  [
    "badge",
    "seed-avatar__badge"
  ],
  [
    "stroke",
    "seed-avatar__stroke"
  ]
];

const defaultVariant = {
  "size": 48,
  "badgeMask": "none"
};

const compoundVariants = [];

export const avatarVariantMap = {
  "badgeMask": [
    "none",
    "circle",
    "flower",
    "shield"
  ],
  "size": [
    "20",
    "24",
    "36",
    "42",
    "48",
    "56",
    "64",
    "80",
    "96",
    "108"
  ]
};

export const avatarVariantKeys = Object.keys(avatarVariantMap);

const avatarCache = new Map();

export function avatar(props) {
  const key = getVariantKey(props, avatarVariantMap);
  const cached = key === undefined ? undefined : avatarCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      avatarSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) avatarCache.set(key, result);
  return result;
}

Object.assign(avatar, { splitVariantProps: (props) => splitVariantProps(props, avatarVariantMap) });

// @recipe(seed): avatar

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export const avatarSeedTagSpec = {
  name: "Avatar",
  axes: ["size"],
  defaults: { size: 48 },
};
