export type Progress = { value: number };
export type Easing = (value: number) => number;

export function ease(value: number) {
  return value * value;
}

export function settle(value: number) {
  return Math.round(value);
}

export const STEP = 2;

export function track() {}
