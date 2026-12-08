import './attachment-input-item.layered.css';
import { createClassName, getVariantKey, mergeVariants, splitVariantProps } from "./shared.mjs";

const attachmentInputItemSlotNames = [
  [
    "root",
    "seed-attachment-input-item__root"
  ],
  [
    "image",
    "seed-attachment-input-item__image"
  ],
  [
    "thumbnail",
    "seed-attachment-input-item__thumbnail"
  ],
  [
    "metadata",
    "seed-attachment-input-item__metadata"
  ],
  [
    "name",
    "seed-attachment-input-item__name"
  ],
  [
    "size",
    "seed-attachment-input-item__size"
  ],
  [
    "badge",
    "seed-attachment-input-item__badge"
  ],
  [
    "badgeLabel",
    "seed-attachment-input-item__badgeLabel"
  ],
  [
    "durationBadge",
    "seed-attachment-input-item__durationBadge"
  ],
  [
    "durationBadgeLabel",
    "seed-attachment-input-item__durationBadgeLabel"
  ],
  [
    "backdrop",
    "seed-attachment-input-item__backdrop"
  ],
  [
    "actionButton",
    "seed-attachment-input-item__actionButton"
  ],
  [
    "removeButton",
    "seed-attachment-input-item__removeButton"
  ],
  [
    "reorderHandle",
    "seed-attachment-input-item__reorderHandle"
  ]
];

const defaultVariant = {
  "type": "general"
};

const compoundVariants = [];

export const attachmentInputItemVariantMap = {
  "type": [
    "general",
    "image"
  ]
};

export const attachmentInputItemVariantKeys = Object.keys(attachmentInputItemVariantMap);

const attachmentInputItemCache = new Map();

export function attachmentInputItem(props) {
  const key = getVariantKey(props, attachmentInputItemVariantMap);
  const cached = key === undefined ? undefined : attachmentInputItemCache.get(key);
  if (cached !== undefined) return cached;

  const variants = mergeVariants(defaultVariant, props);
  const result = Object.freeze(
    Object.fromEntries(
      attachmentInputItemSlotNames.map(([slot, className]) => [
        slot,
        createClassName(className, variants, compoundVariants),
      ]),
    ),
  );
  if (key !== undefined) attachmentInputItemCache.set(key, result);
  return result;
}

Object.assign(attachmentInputItem, { splitVariantProps: (props) => splitVariantProps(props, attachmentInputItemVariantMap) });

// @recipe(seed): attachment-input-item