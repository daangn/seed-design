import type { ValueApi } from "./behaviors";
import type { FieldStateInput } from "./field";

/** @internal */
export type AttachmentStatusDetails =
  | { status: "pending" }
  | { status: "uploading"; progress?: number }
  | { status: "success" }
  | { status: "error" };

/**
 * An entry of an attachment list. Fields beside `id` and the status are platform data that core
 * keeps as they are.
 * @internal
 */
export type AttachmentEntry = { id: string } & AttachmentStatusDetails;

/** @internal */
export interface AttachmentRootSlotState extends Required<FieldStateInput> {
  /** The max entry count, at least 1. */
  max: number;
  count: number;
  /** `count` has reached `max`. */
  full: boolean;
  /** `true` while `disabled`, `readOnly`, or `full`: nothing can be added from the trigger. */
  triggerDisabled: boolean;
}

/** @internal */
export interface AttachmentItemRemoveButtonSlotState {
  /** `true` while `readOnly`. `disabled` still lets held entries be removed. */
  disabled: boolean;
}

/**
 * Clamps a max entry count to at least 1. 1 is single mode, where an add replaces the entry.
 * @internal
 */
export function resolveAttachmentMax(max: number | undefined): number {
  return Math.max(1, max ?? 1);
}

/** @internal */
export function isAttachmentAddLocked(options: FieldStateInput): boolean {
  return (options.disabled ?? false) || (options.readOnly ?? false);
}

/** @internal */
export function attachmentRootSlotState(
  options: FieldStateInput,
  count: number,
  max: number,
): AttachmentRootSlotState {
  const full = count >= max;

  return {
    disabled: options.disabled ?? false,
    readOnly: options.readOnly ?? false,
    invalid: options.invalid ?? false,
    required: options.required ?? false,
    max,
    count,
    full,
    triggerDisabled: isAttachmentAddLocked(options) || full,
  };
}

/** @internal */
export function attachmentItemRemoveButtonSlotState(
  options: FieldStateInput,
): AttachmentItemRemoveButtonSlotState {
  return { disabled: options.readOnly ?? false };
}

function withStatus<Entry extends AttachmentEntry>(
  entry: Entry,
  details: AttachmentStatusDetails,
): Entry {
  const { status: _status, progress: _progress, ...rest } = entry as Entry & { progress?: number };

  return { ...rest, ...details } as Entry;
}

/**
 * List operations every attachment primitive shares. Each returns whether the list changed, and an
 * operation that changes nothing reports no change.
 * @internal
 */
export function attachmentListApi<Entry extends AttachmentEntry>(
  entries: ValueApi<Entry[]>,
  options: () => FieldStateInput,
) {
  return {
    /** Blocked by `readOnly` only. */
    remove: (id: string) => {
      if (options().readOnly) return false;
      const current = entries.get();
      const next = current.filter((entry) => entry.id !== id);
      return next.length !== current.length && entries.set(next);
    },
    /** Blocked by `readOnly` only. */
    clear: () => {
      if (options().readOnly) return false;
      return entries.get().length > 0 && entries.set([]);
    },
    /** Blocked by `disabled` and `readOnly`. Ignores an index out of range or equal indexes. */
    move: (fromIndex: number, toIndex: number) => {
      if (isAttachmentAddLocked(options())) return false;
      const current = entries.get();
      const inRange = (index: number) => index >= 0 && index < current.length;
      if (!inRange(fromIndex) || !inRange(toIndex) || fromIndex === toIndex) return false;
      const next = [...current];
      const [entry] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, entry);
      return entries.set(next);
    },
    /**
     * Never blocked: status comes from uploads, not user input. Replaces the status fields so
     * `progress` does not outlive `"uploading"`, and keeps every other field of the entry.
     */
    updateStatus: (id: string, details: AttachmentStatusDetails) => {
      const current = entries.get();
      if (!current.some((entry) => entry.id === id)) return false;

      return entries.set(
        current.map((entry) => (entry.id === id ? withStatus(entry, details) : entry)),
      );
    },
  };
}
