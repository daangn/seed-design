import * as FloatingUI from "@floating-ui/react";
import { act, render } from "@testing-library/react";
import { afterAll, describe, expect, it, mock } from "bun:test";

import { usePositionedFloating, type PositioningOptions } from "./index";

const actualFloatingUI = { ...FloatingUI };

let lastOptions: Parameters<typeof actualFloatingUI.useFloating>[0];

mock.module("@floating-ui/react", () => ({
  ...actualFloatingUI,
  useFloating: (options: Parameters<typeof actualFloatingUI.useFloating>[0]) => {
    lastOptions = options;
    return actualFloatingUI.useFloating(options);
  },
}));

// Module mocks outlive this file and `mock.restore()` leaves them in place, so hand the
// real exports back to the test files that run after this one.
afterAll(() => {
  mock.module("@floating-ui/react", () => actualFloatingUI);
});

type ReactFloatingMiddleware = FloatingUI.Middleware & { options?: [unknown, unknown] };

// Resolves each middleware's options the way floating-ui would at compute time, with no
// safe-area inset, so a test reads exactly what reaches floating-ui.
async function resolveOptions(props: PositioningOptions) {
  function Floating() {
    const { refs, floatingStyles } = usePositionedFloating({ open: true, ...props });

    return (
      <>
        <button type="button" ref={refs.setReference} />
        <div ref={refs.setFloating} style={floatingStyles}>
          <div ref={refs.setArrow} />
        </div>
      </>
    );
  }

  const { unmount } = render(<Floating />);
  // Flush microtasks so Floating UI position state settles.
  await act(async () => {});
  unmount();
  const floating = document.createElement("div");
  const state = { elements: { floating } } as unknown as FloatingUI.MiddlewareState;

  const middleware = Object.fromEntries(
    (lastOptions?.middleware ?? [])
      .filter((entry): entry is ReactFloatingMiddleware => !!entry)
      .filter((entry) => entry.name !== "rects")
      .map((entry) => {
        const raw = entry.options?.[0];
        const resolved = typeof raw === "function" ? raw(state) : raw;
        if (entry.name === "size") return [entry.name, { padding: resolved.padding }];
        if (entry.name === "shift") {
          const { limiter, ...rest } = resolved;
          return [entry.name, { ...rest, limited: limiter !== undefined }];
        }
        if (entry.name === "arrow") return [entry.name, { padding: resolved.padding }];
        return [entry.name, resolved];
      }),
  );

  return { strategy: lastOptions?.strategy, placement: lastOptions?.placement, middleware };
}

const padding = (value: number) => ({ top: value, right: value, bottom: value, left: value });

describe("usePositionedFloating middleware options", () => {
  it("resolves the shared defaults when nothing is passed", async () => {
    expect(await resolveOptions({})).toEqual({
      strategy: "absolute",
      placement: "bottom",
      middleware: {
        offset: 0,
        flip: { fallbackStrategy: "bestFit", padding: padding(8) },
        shift: { mainAxis: true, crossAxis: false, padding: padding(8), limited: true },
        size: { padding: padding(8) },
        arrow: { padding: 4 },
      },
    });
  });

  it("treats explicitly undefined options as their defaults", async () => {
    expect(
      await resolveOptions({
        strategy: undefined,
        placement: undefined,
        gutter: undefined,
        flip: undefined,
        slide: undefined,
        overflowPadding: undefined,
        arrowPadding: undefined,
      }),
    ).toEqual(await resolveOptions({}));
  });

  it("passes fallback placements with the bestFit strategy", async () => {
    expect((await resolveOptions({ flip: ["top", "left"] })).middleware["flip"]).toEqual({
      fallbackStrategy: "bestFit",
      fallbackPlacements: ["top", "left"],
      padding: padding(8),
    });
  });

  it("drops flip and shift when turned off", async () => {
    const { middleware } = await resolveOptions({ flip: false, slide: false });

    expect(Object.keys(middleware)).toEqual(["offset", "size", "arrow"]);
  });

  it("passes the given gutter, overflowPadding and arrowPadding", async () => {
    const { middleware } = await resolveOptions({
      gutter: 8,
      overflowPadding: 16,
      arrowPadding: 14,
    });

    expect(middleware).toMatchObject({
      offset: 8,
      flip: { padding: padding(16) },
      shift: { padding: padding(16) },
      size: { padding: padding(16) },
      arrow: { padding: 14 },
    });
  });
});
