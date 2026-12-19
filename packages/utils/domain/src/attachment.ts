/** @internal */
export type AttachmentStatusDetails =
  | { readonly status: "pending" }
  | { readonly status: "uploading"; readonly progress?: number }
  | { readonly status: "success" }
  | { readonly status: "error" };

/** @internal */
export type AttachmentEntry<TMeta extends object = { readonly thumbnailUrl: string }> = {
  readonly id: string;
} & TMeta &
  AttachmentStatusDetails;

/** @internal */
export interface AttachmentCapacityOptions {
  readonly maxEntries?: number;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
}

/** @internal */
export function resolveAttachmentMax(maxEntries: number | undefined): number {
  if (maxEntries === undefined) return 1;
  if (!Number.isFinite(maxEntries)) return Number.POSITIVE_INFINITY;
  return Math.max(0, Math.floor(maxEntries));
}

/** @internal */
export function isAttachmentAddLocked(
  currentCount: number,
  options: AttachmentCapacityOptions = {},
): boolean {
  const max = resolveAttachmentMax(options.maxEntries);
  return Boolean(options.disabled || options.readOnly || currentCount >= max);
}

/** @internal */
export function appendAttachments<TEntry extends { readonly id: string }>(
  current: readonly TEntry[],
  incoming: readonly TEntry[],
  options: AttachmentCapacityOptions = {},
): readonly TEntry[] {
  if (options.disabled || options.readOnly || incoming.length === 0) {
    return current;
  }

  const max = resolveAttachmentMax(options.maxEntries);
  if (max <= 0) return current;

  if (max === 1) {
    const first = incoming[0];
    return first ? [first] : current;
  }

  const room = max - current.length;
  if (room <= 0) return current;

  return [...current, ...incoming.slice(0, room)];
}

/** @internal */
export function removeAttachmentById<TEntry extends { readonly id: string }>(
  current: readonly TEntry[],
  id: string,
  options: { readonly readOnly?: boolean } = {},
): readonly TEntry[] {
  if (options.readOnly) return current;

  const index = current.findIndex((entry) => entry.id === id);
  if (index === -1) return current;

  return [...current.slice(0, index), ...current.slice(index + 1)];
}

/** @internal */
export function reorderAttachments<TEntry extends { readonly id: string }>(
  current: readonly TEntry[],
  fromIndex: number,
  toIndex: number,
  options: { readonly disabled?: boolean; readonly readOnly?: boolean } = {},
): readonly TEntry[] {
  if (options.disabled || options.readOnly) return current;
  if (fromIndex < 0 || fromIndex >= current.length) return current;
  if (toIndex < 0 || toIndex >= current.length) return current;
  if (fromIndex === toIndex) return current;

  const next = [...current];
  const [moved] = next.splice(fromIndex, 1);
  if (!moved) return current;
  next.splice(toIndex, 0, moved);
  return next;
}

function isSameStatusDetails(
  entry: AttachmentStatusDetails,
  details: AttachmentStatusDetails,
): boolean {
  if (entry.status !== details.status) return false;

  if (entry.status === "uploading" && details.status === "uploading") {
    return entry.progress === details.progress;
  }

  return true;
}

/**
 * Replaces the status variant on a matching attachment entry while stripping
 * stale fields from previous variants (e.g. `progress` when leaving `"uploading"`).
 * Preserves array reference when the id is missing or status details are unchanged.
 *
 * @internal
 */
export function updateAttachmentStatusById<TEntry extends AttachmentEntry<object>>(
  current: readonly TEntry[],
  id: string,
  details: AttachmentStatusDetails,
): readonly TEntry[] {
  const index = current.findIndex((entry) => entry.id === id);
  if (index === -1) return current;

  const target = current[index];
  if (!target || isSameStatusDetails(target, details)) return current;

  const { status: _prevStatus, ...withoutStatus } = target;
  const base: Record<string, unknown> = { ...withoutStatus };
  delete base["progress"];

  const updated = { ...base, ...details } as TEntry;
  return [...current.slice(0, index), updated, ...current.slice(index + 1)];
}

/** @internal */
export function clearAttachments<TEntry extends { readonly id: string }>(
  current: readonly TEntry[],
  options: { readonly readOnly?: boolean } = {},
): readonly TEntry[] {
  if (options.readOnly || current.length === 0) return current;
  return [];
}
