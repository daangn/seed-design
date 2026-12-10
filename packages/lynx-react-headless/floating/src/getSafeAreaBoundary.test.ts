import { describe, expect, it } from "@rstest/core";

import type { Rect } from "./computePosition.js";
import { getSafeAreaBoundary } from "./getSafeAreaBoundary.js";

function rect(left: number, top: number, right: number, bottom: number): Rect {
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

const root = rect(0, 0, 844, 390);
const insets = { top: 0, right: 84, bottom: 21, left: 0 };

describe("getSafeAreaBoundary", () => {
  it("subtracts insets from root when container is root", () => {
    expect(getSafeAreaBoundary(root, root, insets)).toEqual(rect(0, 0, 760, 369));
  });

  it("does not subtract insets again inside a container already inside the safe area", () => {
    // A layer drawn inside the safe area, like a sheet.
    const container = rect(0, 0, 760, 369);
    expect(getSafeAreaBoundary(root, container, insets)).toEqual(rect(0, 0, 760, 369));
  });

  it("stays inside a container narrower than the safe area", () => {
    const container = rect(100, 50, 700, 300);
    expect(getSafeAreaBoundary(root, container, insets)).toEqual(container);
  });

  it("subtracts insets from container edges outside root", () => {
    // A `container="window"` layer that also covers the native navigation bar outside the Lynx view.
    const window = rect(0, 0, 844, 411);
    expect(getSafeAreaBoundary(root, window, insets)).toEqual(rect(0, 0, 760, 390));
  });

  it("treats missing insets as zero", () => {
    expect(getSafeAreaBoundary(root, root, undefined)).toEqual(root);
  });
});
