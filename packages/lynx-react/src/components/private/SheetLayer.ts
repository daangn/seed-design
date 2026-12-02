/**
 * 시트 레이어 기준 길이다. `vh`·`vw`는 LynxView viewport 기준이라 `container` 레이어나 고정 높이로 삽입된
 * LynxView에서는 레이어와 다르므로, 측정값이 있으면 그 값을 쓴다. 측정 전에는 viewport 단위로 두며, 화면 전체
 * LynxView에서는 두 값이 같다.
 */
export function getSheetLayerLength(size: number | undefined, unit: "vh" | "vw", fraction = 1) {
  return size === undefined ? `${fraction * 100}${unit}` : `${size * fraction}px`;
}

/** Content `maxHeight` prop 값이다. 숫자는 px, `"N%"`는 시트 레이어 높이에 대한 비율이다. */
export type SheetMaxHeight = number | `${number}%`;

/**
 * Content 내부 view의 최대 높이다. `maxHeight`가 없으면 토큰 비율을 쓴다. 내부 view의 부모는 레이어보다 높으므로
 * `%`를 CSS에 그대로 넘기지 않고 레이어 길이로 푼다.
 */
export function getSheetMaxHeight(
  maxHeight: SheetMaxHeight | undefined,
  defaultFraction: string,
  layerHeight: number | undefined,
) {
  if (typeof maxHeight === "number") return `${maxHeight}px`;

  const fraction = maxHeight === undefined ? defaultFraction : Number.parseFloat(maxHeight) / 100;
  return `calc(${fraction} * ${getSheetLayerLength(layerHeight, "vh")})`;
}
