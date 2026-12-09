export type Progress = { value: number };
export type Easing = (value: number) => number;

export function settle(value: number) {
  "main thread";
  return Math.round(value);
}
