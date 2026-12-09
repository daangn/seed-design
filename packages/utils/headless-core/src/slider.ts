// 플랫폼 중립 코드다. React·Lynx·DOM API와 `Object.hasOwn` 같은 일부 Lynx 런타임 미지원 API를 쓰지 않는다.
// 일부 계산은 radix-ui/primitives(https://github.com/radix-ui/primitives, MIT License)에서 가져왔다.

export interface SliderValueOptions {
  min: number;
  max: number;
  /** @default 1 */
  step?: number;
  /** 지정하면 `step`·`minStepsBetweenThumbs` 대신 이 값들에만 맞춘다. */
  allowedValues?: readonly number[];
  /** @default 0 */
  minStepsBetweenThumbs?: number;
  /** `"rtl"`이면 ratio 0이 `max`다. @default "ltr" */
  dir?: "ltr" | "rtl";
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function decimalCount(value: number): number {
  const [mantissa, exponent] = String(value).toLowerCase().split("e");
  const fraction = mantissa.split(".")[1]?.length ?? 0;
  return fraction + (exponent ? Math.max(0, -Number(exponent)) : 0);
}

function roundValue(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function safeStep(step: number | undefined): number {
  return step !== undefined && Number.isFinite(step) && step > 0 ? step : 1;
}

/** `value`의 `[min, max]` 안 위치를 0–100으로 반환한다. 범위가 비면 0이다. */
export function sliderPercent(value: number, min: number, max: number): number {
  if (max === min) return 0;
  return clamp(((value - min) / (max - min)) * 100, 0, 100);
}

/** Root 가로 비율(0 = 왼쪽 끝)을 값으로 바꾼다. ratio를 자르지 않으므로 범위 밖 비율은 `snapSliderValue`가 자른다. */
export function sliderValueAtRatio(ratio: number, options: SliderValueOptions): number {
  const { min, max } = options;
  return options.dir === "rtl" ? max - ratio * (max - min) : min + ratio * (max - min);
}

/** `values`에서 `value`와 가장 가까운 index. 거리가 같으면 앞 index다. */
export function nearestSliderValueIndex(values: readonly number[], value: number): number {
  let index = 0;
  let distance = Math.abs((values[0] ?? value) - value);
  for (let candidate = 1; candidate < values.length; candidate += 1) {
    const candidateDistance = Math.abs(values[candidate] - value);
    if (candidateDistance < distance) {
      index = candidate;
      distance = candidateDistance;
    }
  }
  return index;
}

/** 값을 가장 가까운 allowed value, 또는 범위 안 step 격자로 맞춘다. */
export function snapSliderValue(value: number, options: SliderValueOptions): number {
  const { allowedValues } = options;
  const min = Math.min(options.min, options.max);
  const max = Math.max(options.min, options.max);
  const candidate = Number.isFinite(value) ? value : min;
  if (allowedValues && allowedValues.length > 0) {
    return allowedValues[nearestSliderValueIndex(allowedValues, candidate)];
  }
  const step = safeStep(options.step);
  const decimals = Math.max(decimalCount(step), decimalCount(min));
  return clamp(roundValue(Math.round((candidate - min) / step) * step + min, decimals), min, max);
}

/** 값을 맞춰 오름차순으로 정렬한다. 비어 있으면 `[(min + max) / 2]`에서 시작한다. */
export function normalizeSliderValues(
  values: readonly number[] | undefined,
  options: SliderValueOptions,
): number[] {
  const source = values && values.length > 0 ? values : [(options.min + options.max) / 2];
  return source.map((value) => snapSliderValue(value, options)).sort((a, b) => a - b);
}

function hasMinimumSteps(values: readonly number[], options: SliderValueOptions): boolean {
  const minimumSteps = options.minStepsBetweenThumbs ?? 0;
  if (minimumSteps <= 0 || values.length < 2) return true;
  const step = safeStep(options.step);
  const decimals = decimalCount(step);
  const required = roundValue(minimumSteps * step, decimals);
  for (let index = 1; index < values.length; index += 1) {
    if (roundValue(values[index] - values[index - 1], decimals) < required) return false;
  }
  return true;
}

export interface SliderValuesChange {
  values: number[];
  /** 정렬 뒤 바꾼 값의 index. thumb이 서로 지나치면 요청한 index와 다르다. */
  index: number;
}

/**
 * `values[index]`를 `value`로 바꾼 다음 값 목록을 만든다. 값을 맞추고 정렬하며,
 * 결과가 같거나 `minStepsBetweenThumbs`를 어기면 `null`이다.
 */
export function setSliderValueAt(
  values: readonly number[],
  value: number,
  index: number,
  options: SliderValueOptions,
): SliderValuesChange | null {
  const nextValue = snapSliderValue(value, options);
  const next = [...values];
  next[index] = nextValue;
  next.sort((a, b) => a - b);
  if (!options.allowedValues?.length && !hasMinimumSteps(next, options)) return null;
  if (next.every((candidate, candidateIndex) => candidate === values[candidateIndex])) return null;
  return { values: next, index: next.indexOf(nextValue) };
}

/**
 * `value`에서 `direction` 쪽으로 `multiplier` 칸 옮긴 값. allowed value가 있으면 그 목록에서 칸을 센다.
 * 결과는 맞추기 전 값이므로 `setSliderValueAt`에 넘긴다.
 */
export function stepSliderValue(
  value: number,
  direction: 1 | -1,
  multiplier: number,
  options: SliderValueOptions,
): number {
  const { allowedValues } = options;
  if (!allowedValues || allowedValues.length === 0) {
    return value + safeStep(options.step) * multiplier * direction;
  }
  const sorted = [...allowedValues].sort((a, b) => a - b);
  let current = value;
  for (let count = 0; count < Math.abs(multiplier); count += 1) {
    const index = sorted.indexOf(current);
    if (index === -1) {
      // 목록 밖 값은 가장 가까운 값에서 한 칸 옮긴다. 옮길 수 없으면 가장 가까운 값에 멈춘다.
      const closest = nearestSliderValueIndex(sorted, current);
      current = sorted[closest + direction] ?? sorted[closest];
      continue;
    }
    const next = sorted[index + direction];
    if (next === undefined) break;
    current = next;
  }
  return current;
}

/** thumb 중심이 양 끝에서 Root 밖으로 나가지 않도록 옮길 px. `direction`은 LTR 1, RTL -1이다. */
export function getThumbInBoundsOffset(
  thumbWidth: number,
  percent: number,
  direction: 1 | -1,
): number {
  if (!thumbWidth) return 0;
  const halfWidth = thumbWidth / 2;
  const scaledOffset = (clamp(percent, 0, 100) / 50) * halfWidth;
  return (halfWidth - scaledOffset * direction) * direction;
}

/** thumb 중심을 따르되 track 양 끝에 붙어 넘치지 않도록 label을 옮길 px. */
export function getStickyLabelOffset(
  labelWidth: number,
  percent: number,
  thumbWidth: number,
  trackWidth: number,
  direction: 1 | -1,
): number {
  if (!labelWidth || !trackWidth) return 0;
  const thumbOffset = getThumbInBoundsOffset(thumbWidth, percent, direction);
  const naturalCenter = (percent / 100) * trackWidth + thumbOffset;
  const halfLabel = labelWidth / 2;
  const center = clamp(naturalCenter, halfLabel, trackWidth - halfLabel);
  return (center - (percent / 100) * trackWidth) * direction;
}

export interface SliderDragContext {
  /** 지금 화면에 반영된 값. 직전 `setValues`가 아직 렌더되지 않았으면 그 값을 돌려줘야 한다. */
  values: () => readonly number[];
  /** drag가 값을 바꿨다. `index`는 정렬 뒤 잡고 있는 thumb이다. */
  setValues: (values: number[], index: number) => void;
  /** 값을 바꾼 drag가 취소 없이 끝났다. */
  commit: (values: number[]) => void;
}

export interface SliderDrag {
  /** drag를 시작하고 잡을 thumb을 정한다. `thumbIndex`가 없으면 `ratio`에서 가장 가까운 thumb, ratio도 없으면 첫 `update`에서 정한다. */
  begin: (ratio: number | null, thumbIndex?: number | null) => number | null;
  /** 잡은 thumb을 `ratio` 위치로 옮긴다. 값이 바뀌었으면 `true`다. */
  update: (ratio: number) => boolean;
  /** drag를 끝낸다. 값을 바꿨고 `canceled`가 아니면 마지막 값으로 `commit`한다. */
  end: (canceled?: boolean) => void;
  active: () => boolean;
  /** 잡은 thumb. drag 중이 아니거나 아직 정하지 않았으면 `null`이다. */
  index: () => number | null;
}

/**
 * pointer·touch 이벤트를 모르는 drag·commit 세션. 플랫폼 드라이버가 좌표를 Root 가로 비율로 바꿔
 * `begin`·`update`·`end`를 부르고, 값 저장과 렌더는 `context`가 맡는다.
 */
export function createSliderDrag(
  context: SliderDragContext,
  options: () => SliderValueOptions,
): SliderDrag {
  let active = false;
  let index: number | null = null;
  let changed: number[] | null = null;

  const indexAt = (ratio: number) =>
    nearestSliderValueIndex(context.values(), sliderValueAtRatio(ratio, options()));

  return {
    begin: (ratio, thumbIndex) => {
      active = true;
      changed = null;
      index = thumbIndex ?? (ratio === null ? null : indexAt(ratio));
      return index;
    },
    update: (ratio) => {
      if (!active) return false;
      const current = options();
      const values = context.values();
      const requested = sliderValueAtRatio(ratio, current);
      const result = setSliderValueAt(
        values,
        requested,
        index ?? nearestSliderValueIndex(values, requested),
        current,
      );
      if (!result) return false;
      index = result.index;
      changed = result.values;
      context.setValues(result.values, result.index);
      return true;
    },
    end: (canceled = false) => {
      if (!active) return;
      const committed = canceled ? null : changed;
      active = false;
      index = null;
      changed = null;
      if (committed) context.commit(committed);
    },
    active: () => active,
    index: () => index,
  };
}
