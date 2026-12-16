/** @internal */
export const KEYBOARD_AVOIDANCE_EPSILON_PX = 1;

/** @internal */
export interface VerticalRect {
  top: number;
  bottom: number;
}

/** @internal */
export interface SafeArea {
  safeTop: number;
  safeBottom: number;
  spacerHeight: number;
}

/** @internal */
export interface CalculateSafeAreaOptions {
  viewport: VerticalRect;
  keyboardOcclusionTop: number;
  toolbarHeight: number;
  keyboardGap: number;
}

/** @internal */
export type AvoidanceTargetKind =
  | "field"
  | "fieldBody"
  | "control"
  | "native"
  | "anchor"
  | "fieldBottom";

/** @internal */
export interface AvoidanceTarget {
  kind: AvoidanceTargetKind;
  rect: VerticalRect;
}

/** @internal */
export interface AvoidanceTargetCandidates {
  field?: VerticalRect | null;
  fieldBody?: VerticalRect | null;
  control?: VerticalRect | null;
  native?: VerticalRect | null;
  anchor?: VerticalRect | null;
}

function normalizeNonNegativeFinite(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

/**
 * Computes the vertical region in screen coordinates not covered by the keyboard and toolbar.
 * @internal
 */
export function calculateSafeArea({
  viewport,
  keyboardOcclusionTop,
  toolbarHeight,
  keyboardGap,
}: CalculateSafeAreaOptions): SafeArea {
  const normalizedToolbarHeight = normalizeNonNegativeFinite(toolbarHeight);
  const normalizedKeyboardGap = normalizeNonNegativeFinite(keyboardGap);
  const normalizedViewportBottom = Math.max(viewport.top, viewport.bottom);

  const safeBottom = Math.min(
    normalizedViewportBottom,
    Math.max(viewport.top, keyboardOcclusionTop - normalizedToolbarHeight - normalizedKeyboardGap),
  );

  return {
    safeTop: viewport.top,
    safeBottom,
    spacerHeight: normalizedViewportBottom - safeBottom,
  };
}

/**
 * Builds the region from the control to the footer, excluding the Field header.
 * @internal
 */
export function createFieldBodyRect(
  field: VerticalRect | null,
  control: VerticalRect | null,
  epsilon = KEYBOARD_AVOIDANCE_EPSILON_PX,
): VerticalRect | null {
  if (field === null || control === null) return null;

  const normalizedEpsilon = Math.max(0, epsilon);
  const fieldHeight = field.bottom - field.top;
  const controlHeight = control.bottom - control.top;

  if (
    fieldHeight < 0 ||
    controlHeight < 0 ||
    control.top < field.top - normalizedEpsilon ||
    control.bottom > field.bottom + normalizedEpsilon
  ) {
    return null;
  }

  return { top: control.top, bottom: Math.max(field.bottom, control.bottom) };
}

/**
 * Selects the largest semantic unit that fits entirely on screen. Priority is Field, Field body,
 * Field bottom, control, native control, then the precise anchor. If the Field body is too large,
 * the Field body's bottom point is used before the control so the footer of an autoresize Field can
 * be tracked.
 * @internal
 */
export function selectLargestFittingTarget(
  candidates: AvoidanceTargetCandidates,
  safeArea: Pick<SafeArea, "safeTop" | "safeBottom">,
  epsilon = KEYBOARD_AVOIDANCE_EPSILON_PX,
): AvoidanceTarget | null {
  const availableHeight = Math.max(0, safeArea.safeBottom - safeArea.safeTop);
  const normalizedEpsilon = Math.max(0, epsilon);

  const fieldCandidates: readonly (readonly [
    AvoidanceTargetKind,
    VerticalRect | null | undefined,
  ])[] = [
    ["field", candidates.field],
    ["fieldBody", candidates.fieldBody],
  ];

  const fallbackCandidates: readonly (readonly [
    AvoidanceTargetKind,
    VerticalRect | null | undefined,
  ])[] = [
    ["control", candidates.control],
    ["native", candidates.native],
    ["anchor", candidates.anchor],
  ];

  for (const [kind, rect] of fieldCandidates) {
    if (!rect) {
      continue;
    }

    const targetHeight = rect.bottom - rect.top;

    if (targetHeight >= 0 && targetHeight <= availableHeight + normalizedEpsilon) {
      return { kind, rect };
    }
  }

  const fieldBody = candidates.fieldBody;
  const fieldBodyHeight = fieldBody ? fieldBody.bottom - fieldBody.top : -1;

  if (
    fieldBody &&
    Number.isFinite(fieldBody.top) &&
    Number.isFinite(fieldBody.bottom) &&
    fieldBodyHeight > availableHeight + normalizedEpsilon
  ) {
    return {
      kind: "fieldBottom",
      rect: { top: fieldBody.bottom, bottom: fieldBody.bottom },
    };
  }

  for (const [kind, rect] of fallbackCandidates) {
    if (!rect) {
      continue;
    }

    const targetHeight = rect.bottom - rect.top;

    if (targetHeight >= 0 && targetHeight <= availableHeight + normalizedEpsilon) {
      return { kind, rect };
    }
  }

  return null;
}

/**
 * Scroll offset delta to apply: positive moves down, negative moves up.
 * @internal
 */
export function calculateSignedScrollDelta(
  target: VerticalRect,
  safeArea: Pick<SafeArea, "safeTop" | "safeBottom">,
  epsilon = KEYBOARD_AVOIDANCE_EPSILON_PX,
): number {
  const normalizedEpsilon = Math.max(0, epsilon);

  if (target.top < safeArea.safeTop - normalizedEpsilon) {
    return target.top - safeArea.safeTop;
  }

  if (target.bottom > safeArea.safeBottom + normalizedEpsilon) {
    return target.bottom - safeArea.safeBottom;
  }

  return 0;
}

/** @internal */
export function clampScrollOffset(offset: number, maxOffset: number): number {
  return Math.min(Math.max(0, offset), Math.max(0, maxOffset));
}

/** @internal */
export function hasMeaningfulGeometryChange(
  previous: number,
  next: number,
  epsilon = KEYBOARD_AVOIDANCE_EPSILON_PX,
): boolean {
  return Math.abs(next - previous) > Math.max(0, epsilon);
}
