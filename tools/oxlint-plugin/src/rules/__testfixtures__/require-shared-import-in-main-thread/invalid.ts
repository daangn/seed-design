import { clamp, format, Spring } from "@seed-design/utils";
import * as Utils from "@seed-design/utils";

export function onScrollMT(value: number) {
  "main thread";
  return clamp(value, 0, 1);
}

export const onTouchMoveMT = (value: number) => {
  "main thread";
  const step = () => clamp(value, 0, 1);
  return Utils.round(step());
};

export function onTouchEndMT(value: number) {
  "main-thread";
  return format`${new Spring(value).value}${new Utils.Spring(value).value}` + Utils.format`${value}`;
}
