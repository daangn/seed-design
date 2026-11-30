/** 위치 애니메이션과 배경 농도의 관계. 레이아웃 변경 중에도 이 기준을 유지한다. */
export interface ProgressMapping {
  kind: "transition" | "drag";
  fromPosition: number;
  fromProgress: number;
  toPosition: number;
  toProgress: number;
  /**
   * 배경 농도가 바뀌는 위치 구간. 있으면 위치를 `clamp(p, lower, upper) - lower`로 바꿔 보간하므로 나머지
   * 위치 값도 바꾼 값으로 둔다. `lower` 이하는 농도 0, `upper` 이상은 농도 1이 된다.
   */
  fadeRange?: FadeRange;
}

export interface FadeRange {
  lower: number;
  upper: number;
}

/** 위치를 `fadeRange` 구간 안의 거리로 바꾼다. 구간이 없으면 그대로 둔다. */
export function toFadeSpace(position: number, fadeRange: FadeRange | undefined): number {
  "main thread";
  if (!fadeRange) return position;
  return Math.min(Math.max(position, fadeRange.lower), fadeRange.upper) - fadeRange.lower;
}

export function getSheetProgress(rawPosition: number, mapping: ProgressMapping): number {
  "main thread";
  const { kind, fromPosition, fromProgress, toPosition, toProgress, fadeRange } = mapping;
  const position = toFadeSpace(rawPosition, fadeRange);
  let progress: number;
  if (kind === "drag" && position <= fromPosition) {
    progress = fromPosition > 0 ? (position / fromPosition) * fromProgress : 0;
  } else if (toPosition === fromPosition) {
    progress = toProgress;
  } else {
    progress =
      fromProgress +
      ((position - fromPosition) / (toPosition - fromPosition)) * (toProgress - fromProgress);
  }
  return Math.max(0, Math.min(1, progress));
}
