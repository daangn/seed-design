import { runOnBackground } from "@lynx-js/react";
import type { Progress } from "./engine";
import { type Easing, settle, STEP, track } from "./engine";
import * as Geometry from "./shape";
import { Shape } from "./shape";
import { clamp } from "@seed-design/utils";
import { ease } from "./engine" with { runtime: "shared" };

export function onScrollMT(value: number, easing: Easing): Progress {
  "main thread";
  const shape: Shape = { size: value * STEP };
  const point: Geometry.Shape = { size: ease(shape.size) };
  const next: typeof point = { size: easing(point.size) };
  runOnBackground(track)();
  runOnBackground(() => track())();
  return { value: next.size };
}

// The worklet transform reads only the first statement as the directive.
export function notMainThread(value: number) {
  "use strict";
  "main thread";
  return settle(value);
}

export function onTap(value: number) {
  "background only";
  return settle(clamp(value, 0, 1));
}
