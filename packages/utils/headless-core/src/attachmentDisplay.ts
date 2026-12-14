import {
  attachmentItemRemoveButtonSlotState,
  attachmentListApi,
  attachmentRootSlotState,
  isAttachmentAddLocked,
  resolveAttachmentMax,
  type AttachmentEntry,
} from "./attachment";
import { createValue } from "./behaviors";
import { primitive } from "./compose";
import type { FieldStateInput } from "./field";

/** @internal */
export interface AttachmentDisplayPrimitiveOptions<
  Entry extends AttachmentEntry = AttachmentEntry,
> extends FieldStateInput {
  entries?: Entry[];
  defaultEntries?: Entry[];
  onEntriesChange?: (entries: Entry[]) => void;
  /** Clamped to at least 1. At 1, `addEntries` replaces the entry. @default 1 */
  maxEntries?: number;
}

/** @internal */
export interface AttachmentDisplayPrimitiveState<Entry extends AttachmentEntry = AttachmentEntry> {
  entries: Entry[];
}

/**
 * Builds an attachment display primitive over the platform's entry type. The entries come from
 * outside, such as a media picker, so adding them validates nothing.
 * @internal
 */
export function createAttachmentDisplayPrimitive<
  Entry extends AttachmentEntry = AttachmentEntry,
>() {
  type Options = AttachmentDisplayPrimitiveOptions<Entry>;
  const maxOf = (options: Options) => resolveAttachmentMax(options.maxEntries);

  return primitive<Options>("attachment-display")
    .use(createValue("entries", { fallback: [] as Entry[] }))
    .define({
      api: ({ entries }, context) => {
        const list = attachmentListApi(entries, context.options);

        return {
          /**
           * Blocked by `disabled` and `readOnly`. In single mode the first entry replaces the held
           * one, even when full; otherwise entries past the room left are dropped.
           */
          addEntries: (incoming: readonly Entry[]) => {
            const options = context.options();
            if (isAttachmentAddLocked(options) || incoming.length === 0) return false;
            const max = maxOf(options);
            if (max === 1) return entries.set([incoming[0]]);
            const current = entries.get();
            const room = max - current.length;
            if (room <= 0) return false;
            return entries.set([...current, ...incoming.slice(0, room)]);
          },
          removeEntry: list.remove,
          clearEntries: list.clear,
          reorderEntry: list.move,
          updateEntryStatus: list.updateStatus,
        };
      },
      slots: {
        root: (state, options) =>
          attachmentRootSlotState(options, state.entries.length, maxOf(options)),
        itemRemoveButton: (_state, options) => attachmentItemRemoveButtonSlotState(options),
      },
    });
}

/** @internal */
export const attachmentDisplayPrimitive = /*#__PURE__*/ createAttachmentDisplayPrimitive();
