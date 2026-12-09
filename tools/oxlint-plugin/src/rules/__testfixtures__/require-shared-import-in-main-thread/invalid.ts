import { clamp } from "@seed-design/utils";
import * as Engine from "./engine";
import { ease, format, Spring } from "./engine";

export function onScrollMT(value: number) {
  "main thread";
  return clamp(value, 0, 1);
}

export const onTouchMoveMT = (value: number) => {
  "main thread";
  const step = () => ease(value);
  return Engine.settle(step());
};

export function onTouchEndMT(value: number) {
  "main-thread";
  return format`${new Spring(value).value}`;
}
