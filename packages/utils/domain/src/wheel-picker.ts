/** @internal */
export const DEFAULT_WHEEL_LOOP_BUFFER_VIEWPORTS = 12;

/** @internal */
export const DEFAULT_WHEEL_RECENTER_BUFFER_VIEWPORTS = 2;

/** @internal */
export function getWheelLoopSideCycleCount(
  optionCount: number,
  visibleItemCount: number,
  bufferViewports = DEFAULT_WHEEL_LOOP_BUFFER_VIEWPORTS,
): number {
  if (optionCount <= 1) return 0;
  return Math.ceil((bufferViewports * visibleItemCount) / optionCount);
}

/** @internal */
export function getWheelPhysicalOptionCount(
  optionCount: number,
  visibleItemCount: number,
  loop: boolean,
  bufferViewports = DEFAULT_WHEEL_LOOP_BUFFER_VIEWPORTS,
): number {
  if (!loop || optionCount <= 1) return optionCount;

  return (
    optionCount *
    (getWheelLoopSideCycleCount(optionCount, visibleItemCount, bufferViewports) * 2 + 1)
  );
}

/** @internal */
export function toWheelLogicalIndex(physicalIndex: number, optionCount: number): number {
  if (optionCount <= 0) return -1;
  return ((physicalIndex % optionCount) + optionCount) % optionCount;
}

/** @internal */
export function getWheelCentralPhysicalIndex(
  logicalIndex: number,
  optionCount: number,
  visibleItemCount: number,
  loop: boolean,
  bufferViewports = DEFAULT_WHEEL_LOOP_BUFFER_VIEWPORTS,
): number {
  if (!loop || optionCount <= 1) return logicalIndex;

  return (
    getWheelLoopSideCycleCount(optionCount, visibleItemCount, bufferViewports) * optionCount +
    logicalIndex
  );
}

/** @internal */
export function resolveWheelSnapIndex(
  scrollOffset: number,
  itemSize: number,
  itemCount: number,
): number {
  if (itemCount <= 0 || itemSize <= 0) return 0;
  const rawIndex = Math.round(scrollOffset / itemSize);
  return Math.min(Math.max(rawIndex, 0), itemCount - 1);
}

/** @internal */
export interface WheelMomentumOptions {
  readonly scrollOffset: number;
  readonly velocity: number;
  readonly itemSize: number;
  readonly itemCount: number;
  readonly momentumDuration?: number;
  readonly maxMomentumItems?: number;
}

/** @internal */
export function projectWheelMomentumTarget(options: WheelMomentumOptions): {
  readonly index: number;
  readonly offset: number;
} {
  const {
    scrollOffset,
    velocity,
    itemSize,
    itemCount,
    momentumDuration = 180,
    maxMomentumItems = 3,
  } = options;

  if (itemCount <= 0 || itemSize <= 0) {
    return { index: 0, offset: 0 };
  }

  const maxOffset = itemSize * maxMomentumItems;
  const momentumOffset = Math.min(Math.max(velocity * momentumDuration, -maxOffset), maxOffset);
  const projectedOffset = scrollOffset + momentumOffset;
  const index = resolveWheelSnapIndex(projectedOffset, itemSize, itemCount);

  return { index, offset: index * itemSize };
}

/** @internal */
export interface WheelLoopRecenterOptions {
  readonly physicalIndex: number;
  readonly optionCount: number;
  readonly visibleItemCount: number;
  readonly physicalOptionCount: number;
  readonly recenterBufferViewports?: number;
  readonly loopBufferViewports?: number;
}

/**
 * Returns the central physical index to jump to when an infinite-loop wheel
 * drifts into its edge buffer, or `null` when no recenter is needed.
 *
 * @internal
 */
export function computeWheelLoopRecenter(options: WheelLoopRecenterOptions): number | null {
  const {
    physicalIndex,
    optionCount,
    visibleItemCount,
    physicalOptionCount,
    recenterBufferViewports = DEFAULT_WHEEL_RECENTER_BUFFER_VIEWPORTS,
    loopBufferViewports = DEFAULT_WHEEL_LOOP_BUFFER_VIEWPORTS,
  } = options;

  if (optionCount <= 1 || physicalOptionCount <= optionCount) return null;

  const boundaryBuffer = visibleItemCount * recenterBufferViewports;

  const shouldRecenter =
    physicalIndex <= boundaryBuffer || physicalIndex >= physicalOptionCount - 1 - boundaryBuffer;

  if (!shouldRecenter) return null;

  const logicalIndex = toWheelLogicalIndex(physicalIndex, optionCount);

  const centralIndex = getWheelCentralPhysicalIndex(
    logicalIndex,
    optionCount,
    visibleItemCount,
    true,
    loopBufferViewports,
  );

  return centralIndex === physicalIndex ? null : centralIndex;
}

/**
 * Computes step delta from `fromIndex` to `toIndex`.
 * In loop mode, returns the shortest signed rotational distance across the ring.
 *
 * @internal
 */
export function computeWheelStepDelta(
  fromIndex: number,
  toIndex: number,
  optionCount: number,
  loop = false,
): number {
  if (optionCount <= 0) return 0;
  if (!loop || optionCount <= 1) return toIndex - fromIndex;

  const from = toWheelLogicalIndex(fromIndex, optionCount);
  const to = toWheelLogicalIndex(toIndex, optionCount);
  let delta = to - from;
  const half = optionCount / 2;
  if (delta > half) delta -= optionCount;
  if (delta < -half) delta += optionCount;
  return delta;
}

/** @internal */
export function resolveWheelReleaseDuration(
  releaseDistance: number,
  itemSize: number,
  options: {
    readonly minDuration?: number;
    readonly maxDuration?: number;
    readonly msPerItem?: number;
  } = {},
): number {
  const { minDuration = 220, maxDuration = 360, msPerItem = 40 } = options;
  if (itemSize <= 0) return minDuration;
  const steps = Math.abs(releaseDistance) / itemSize;
  return Math.min(maxDuration, Math.max(minDuration, minDuration + steps * msPerItem));
}
