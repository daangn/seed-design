import * as actualReactLynx from "@lynx-js/react" with { rstest: "importActual" };
import { createElement, type ReactNode } from "@lynx-js/react";
import { renderHook } from "@lynx-js/react/testing-library";
import { beforeEach, describe, expect, it, rs } from "@rstest/core";

import { SeedProvider } from "../contexts/SeedContext";
import { useIconColor } from "./useIconColor";

const testState = rs.hoisted(() => ({
  theme: "light" as "light" | "dark",
  workletCalls: [] as number[],
}));

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(SeedProvider, { preferredColorScheme: testState.theme }, children);

rs.mock("@lynx-js/react", () => ({
  ...actualReactLynx,
  runOnMainThread:
    () =>
    (...args: unknown[]) => {
      testState.workletCalls.push(args.length);
    },
}));

describe("useIconColor", () => {
  beforeEach(() => {
    testState.theme = "light";
    testState.workletCalls.length = 0;
  });

  it("avoids cross-thread calls on mount and resynchronizes after theme changes", () => {
    const { rerender } = renderHook(() => useIconColor([]), { wrapper });

    expect(testState.workletCalls).toEqual([]);

    testState.theme = "dark";
    rerender();

    expect(testState.workletCalls).toEqual([3]);
  });
});
