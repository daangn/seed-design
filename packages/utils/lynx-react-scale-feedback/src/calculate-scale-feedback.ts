/**
 * Calculates SEED's fixed-distance scale ratio directly on the Main Thread.
 * @internal
 */
export function calculateScaleFeedback(width: number, height: number): number {
  "main thread";

  // Same values as WIDTH_DIVISOR, MIN_BASIS, and SCALE_DEPTH in
  // packages/qvism-preset/src/utils/scale-feedback.ts. No check compares the two, so change both
  // together.
  const basis = Math.max(height, width / 4, 24);
  return basis > 0 ? (basis - 2) / basis : 1;
}

/**
 * Treats unknown values as default motion and matches only the exact reduced value.
 * @internal
 */
export function isReducedMotion(value: unknown): boolean {
  return value === "reduced";
}
