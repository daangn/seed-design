/** @internal */
export interface SliderGeometry {
  left: number;
  width: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** @internal */
export function clampRatio(value: number): number {
  return clamp(value, 0, 1);
}

/**
 * Ratio that, multiplied by the thumb size, equals `getThumbInBoundsOffset(thumbWidth, percent, 1)`.
 * CSS computes `thumb size * ratio` without measuring the thumb, so the position is settled from the first render.
 * @internal
 */
export function thumbOffsetRatio(percent: number): number {
  return Math.round((0.5 - clamp(percent, 0, 100) / 100) * 10_000) / 10_000;
}

/** @internal */
export function eventPageX(event: unknown): number {
  const target = event as {
    touches?: Array<{ pageX?: unknown; clientX?: unknown }>;
    changedTouches?: Array<{ pageX?: unknown; clientX?: unknown }>;
    pageX?: unknown;
    clientX?: unknown;
    detail?: { x?: unknown };
  } | null;

  const touch = target?.touches?.[0] ?? target?.changedTouches?.[0];

  const candidates = [
    touch?.pageX,
    touch?.clientX,
    target?.pageX,
    target?.clientX,
    target?.detail?.x,
  ];

  for (const candidate of candidates) {
    const number = Number(candidate);
    if (Number.isFinite(number)) return number;
  }

  return Number.NaN;
}

/** @internal */
export function geometryFromRect(value: unknown): SliderGeometry | null {
  const rect = value as { left?: unknown; width?: unknown } | null | undefined;
  const left = Number(rect?.left);
  const width = Number(rect?.width);
  return Number.isFinite(left) && Number.isFinite(width) && width > 0 ? { left, width } : null;
}
