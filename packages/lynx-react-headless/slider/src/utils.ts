export interface SliderGeometry {
  left: number;
  width: number;
}

export function clampRatio(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * thumb 크기에 곱하면 `getThumbInBoundsOffset(thumbWidth, percent, 1)`과 같은 보정값이 되는 비율입니다.
 * thumb 크기를 측정하지 않고 CSS에서 `thumb 크기 * 비율`로 계산하므로 첫 렌더부터 위치가 확정됩니다.
 */
export function thumbOffsetRatio(percent: number): number {
  return Math.round((0.5 - Math.min(100, Math.max(0, percent)) / 100) * 10_000) / 10_000;
}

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

export function geometryFromRect(value: unknown): SliderGeometry | null {
  const rect = value as { left?: unknown; width?: unknown } | null | undefined;
  const left = Number(rect?.left);
  const width = Number(rect?.width);
  return Number.isFinite(left) && Number.isFinite(width) && width > 0 ? { left, width } : null;
}
