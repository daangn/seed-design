/** @internal */
export interface SegmentFlags {
  masked?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
}

/** @internal */
export interface PlanDistributionOptions {
  lengths: readonly number[];
  flags: readonly SegmentFlags[];
  startIndex: number;
  text: string;
}

/** @internal */
export interface DistributionPlan {
  updates: Record<number, string>;
  focusIndex: number;
  focusCaret: 0 | "end";
}

/** @internal */
export function planDistribution({
  lengths,
  flags,
  startIndex,
  text,
}: PlanDistributionOptions): DistributionPlan {
  const updates: Record<number, string> = {};

  if (startIndex < 0 || startIndex >= lengths.length) {
    return { updates, focusIndex: startIndex, focusCaret: "end" };
  }

  let rest = text;
  let focusIndex = startIndex;
  let focusCaret: 0 | "end" = "end";

  for (let i = startIndex; i < lengths.length; i++) {
    const segmentLength = lengths[i];
    if (segmentLength === undefined) break;

    const chunk = rest.slice(0, segmentLength);
    rest = rest.slice(segmentLength);
    updates[i] = chunk;

    const hasNext = i + 1 < lengths.length;
    const nextFlags = flags[i + 1];
    const isFull = chunk.length === segmentLength;
    const canFocusNext = hasNext && !nextFlags?.disabled;

    if (isFull && canFocusNext) {
      focusIndex = i + 1;
      focusCaret = 0;
    } else {
      focusIndex = i;
      focusCaret = "end";
    }

    const canFillNext =
      hasNext && !nextFlags?.masked && !nextFlags?.readOnly && !nextFlags?.disabled;

    if (!isFull || rest === "" || !canFillNext) break;
  }

  return { updates, focusIndex, focusCaret };
}

/** @internal */
export const digitsOnly = (value: string) => value.replace(/\D/g, "");

const SEPARATED_DATE = /^\s*(\d{4})\D+(\d{1,2})\D+(\d{1,2})\D*$/;
const COMPACT_DATE = /^\s*(\d{4})(\d{2})(\d{2})\s*$/;

/** @internal */
export interface NormalizeBirthDateOptions {
  allowCompact?: boolean;
}

/** @internal */
export function normalizeBirthDate(
  value: string,
  length: number,
  { allowCompact = true }: NormalizeBirthDateOptions = {},
): string | null {
  if (length !== 6 && length !== 8) return null;

  const match = SEPARATED_DATE.exec(value) ?? (allowCompact ? COMPACT_DATE.exec(value) : null);
  if (!match) return null;

  const year = match[1];
  const month = match[2];
  const day = match[3];
  if (year === undefined || month === undefined || day === undefined) return null;

  const date = `${year}${month.padStart(2, "0")}${day.padStart(2, "0")}`;

  return length === 6 ? date.slice(2) : date;
}

/** @internal */
export interface MaskedSelectionCheck {
  start: number | null;
  end: number | null;
  length: number;
  allowSelectAll?: boolean;
  allowPastEnd?: boolean;
}

/** @internal */
export function shouldClampMaskedCaret({
  start,
  end,
  length,
  allowSelectAll = true,
  allowPastEnd = false,
}: MaskedSelectionCheck): boolean {
  const atEnd = allowPastEnd
    ? start === end && start !== null && start >= length
    : start === length && end === length;

  if (atEnd) return false;

  if (allowSelectAll && start === 0 && end === length) return false;

  return true;
}
