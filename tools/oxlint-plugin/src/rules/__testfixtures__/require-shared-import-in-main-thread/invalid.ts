import { clamp } from "@seed-design/utils";
import * as Engine from "./engine";
import { ease } from "./engine";

export function onScrollMT(value: number) {
  "main thread";
  return clamp(value, 0, 1);
}

export const onTouchMoveMT = (value: number) => {
  "main thread";
  const step = () => ease(value);
  return Engine.settle(step());
};
