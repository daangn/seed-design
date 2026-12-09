import { runOnBackground } from "@lynx-js/react";
import type { Progress } from "./engine";
import { type Easing, settle } from "./engine";
import * as Geometry from "./shape";
import { Shape } from "./shape";
import { clamp, STEP, track } from "@seed-design/utils";
import { round } from "@seed-design/utils" with { runtime: "shared" };

export function onScrollMT(value: number, easing: Easing): Progress {
  "main thread";
  const shape: Shape = { size: value * STEP };
  const point: Geometry.Shape = { size: round(shape.size) };
  const next: typeof point = { size: easing(point.size) };
  // Relative imports are not checked: they often export `'main thread'` functions.
  settle(next.size);
  runOnBackground(track)();
  runOnBackground(() => track())();
  return { value: next.size };
}

// The worklet transform reads only the first statement as the directive.
export function notMainThread(value: number) {
  "use strict";
  "main thread";
  return clamp(value, 0, 1);
}

export function onTap(value: number) {
  "background only";
  return clamp(value, 0, 1);
}
