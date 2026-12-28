import "@testing-library/jest-dom";
import { createRef, memo, useState } from "@lynx-js/react";
import { act, fireEvent, render } from "@lynx-js/react/testing-library";
import type { NodesRef } from "@lynx-js/types";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { afterEach, describe, expect, it, rs } from "@rstest/core";

import { SeedProvider } from "../../contexts/SeedContext";
import { Text } from "../Text";
import { Box, type BoxProps } from "./Box";

interface TestLynxGlobal {
  lynx?: {
    getJSModule?(name: "GlobalEventEmitter"): { emit(eventName: string): void };
    __globalProps?: {
      safeAreaInsetTop?: number;
      safeAreaInsetRight?: number;
      safeAreaInsetBottom?: number;
      safeAreaInsetLeft?: number;
    };
  };
  lynxTestingEnv?: {
    backgroundThread: {
      globalThis: TestLynxGlobal;
    };
    mainThread: {
      globalThis: TestLynxGlobal;
    };
  };
}

function getRenderedRoot() {
  const root = elementTree.root;

  if (!root) {
    throw new Error("Expected Lynx render root to exist.");
  }

  return root;
}

function expectStyle(style: CSSStyleDeclaration, expected: Record<string, string>) {
  for (const [key, value] of Object.entries(expected)) {
    expect(style.getPropertyValue(key)).toBe(value);
  }
}

function setGlobalProps(
  globalProps: NonNullable<NonNullable<TestLynxGlobal["lynx"]>["__globalProps"]>,
) {
  const lynxTestingEnv = (globalThis as TestLynxGlobal).lynxTestingEnv;
  const globals = [
    globalThis as TestLynxGlobal,
    lynxTestingEnv?.backgroundThread.globalThis,
    lynxTestingEnv?.mainThread.globalThis,
  ].filter((global): global is TestLynxGlobal => Boolean(global));

  for (const global of globals) {
    global.lynx = {
      ...global.lynx,
      __globalProps: globalProps,
    };
  }
}

function emitGlobalPropsChanged() {
  const backgroundLynx = (globalThis as TestLynxGlobal).lynxTestingEnv?.backgroundThread.globalThis
    .lynx;

  if (!backgroundLynx?.getJSModule) {
    throw new Error("Expected Lynx background thread globals to be available.");
  }

  backgroundLynx.getJSModule("GlobalEventEmitter").emit("onGlobalPropsChanged");
}

describe("Box", () => {
  afterEach(() => {
    setGlobalProps({});
    rs.unstubAllGlobals();
  });

  it("resolves top and bottom safe area padding from global props", () => {
    setGlobalProps({
      safeAreaInsetTop: 47,
      safeAreaInsetBottom: 34,
    });

    render(
      <Box className="box-test" pt="safeArea" pb="safeArea">
        <Text>Box content</Text>
      </Box>,
    );

    const box = getRenderedRoot().querySelector(".box-test");

    expect(box).toBeInTheDocument();
    expectStyle((box as HTMLElement).style, {
      "padding-top": "47px",
      "padding-bottom": "34px",
    });
  });

  it("resolves left and right safe area padding from global props", () => {
    setGlobalProps({
      safeAreaInsetRight: 62,
      safeAreaInsetLeft: 59,
    });

    render(
      <Box className="box-test" pl="safeArea" pr="safeArea">
        <Text>Box content</Text>
      </Box>,
    );

    const box = getRenderedRoot().querySelector(".box-test");

    expect(box).toBeInTheDocument();
    expectStyle((box as HTMLElement).style, {
      "padding-left": "59px",
      "padding-right": "62px",
    });
  });

  it("resolves margin with side over axis over all", () => {
    render(<Box className="box-test" m="x1" mx="x2" ml="x3" />);

    const box = getRenderedRoot().querySelector(".box-test");

    expectStyle((box as HTMLElement).style, {
      "margin-top": "var(--seed-dimension-x1)",
      "margin-right": "var(--seed-dimension-x2)",
      "margin-bottom": "var(--seed-dimension-x1)",
      "margin-left": "var(--seed-dimension-x3)",
    });
  });

  it("keeps auto margin", () => {
    render(<Box className="box-test" ml="auto" />);

    const box = getRenderedRoot().querySelector(".box-test");

    expectStyle((box as HTMLElement).style, { "margin-left": "auto" });
  });

  it("negates bleed values with side over axis over all", () => {
    render(<Box className="box-test" bleed="4px" bleedX="8px" bleedLeft="12px" />);

    const box = getRenderedRoot().querySelector(".box-test");

    // happy-dom folds the constant `calc(4px * -1)` that Box emits.
    expectStyle((box as HTMLElement).style, {
      "margin-top": "calc(-4px)",
      "margin-right": "calc(-8px)",
      "margin-bottom": "calc(-4px)",
      "margin-left": "calc(-12px)",
    });
  });

  it("negates safe area bleed from global props", () => {
    setGlobalProps({
      safeAreaInsetRight: 62,
      safeAreaInsetLeft: 59,
    });

    render(<Box className="box-test" bleedX="safeArea" />);

    const box = getRenderedRoot().querySelector(".box-test");

    expectStyle((box as HTMLElement).style, {
      "margin-left": "calc(-59px)",
      "margin-right": "calc(-62px)",
    });
  });

  it("negates the env() fallback when the host omits safe area bleed insets", () => {
    render(<Box className="box-test" bleedX="safeArea" />);

    const box = getRenderedRoot().querySelector(".box-test");

    expectStyle((box as HTMLElement).style, {
      "margin-left": "calc(env(safe-area-inset-left) * -1)",
      "margin-right": "calc(env(safe-area-inset-right) * -1)",
    });
  });

  it("rejects dimension tokens as bleed values", () => {
    // @ts-expect-error Lynx drops an inline calc() that contains a token's var().
    render(<Box bleedX="x4" />);
  });

  it("lets style override margin props", () => {
    render(<Box className="box-test" mt="x4" style={{ marginTop: "3px" }} />);

    const box = getRenderedRoot().querySelector(".box-test");

    expectStyle((box as HTMLElement).style, { "margin-top": "3px" });
  });

  it("rejects margin and bleed props together", () => {
    // @ts-expect-error margin and bleed props both resolve to margin-*.
    render(<Box m="x1" bleedX="8px" />);
  });

  it("keeps token styles, user overrides, native props, ref, and taps on the root view", () => {
    const ref = createRef<NodesRef>();
    const onTap = rs.fn();

    render(
      <Box
        ref={ref}
        id="box-root"
        className="box-test"
        accessibility-element
        accessibility-label="요약 카드"
        bindtap={onTap}
        p="x3"
        borderRadius="r3"
        style={{ paddingLeft: "24px" }}
      >
        <Text>Box content</Text>
      </Box>,
    );

    const box = getRenderedRoot().querySelector("#box-root") as HTMLElement;

    expect(box.tagName.toLowerCase()).toBe("view");
    expect(box).toHaveClass("box-test");
    expect(box).toHaveAttribute("accessibility-label", "요약 카드");
    expectStyle(box.style, {
      "padding-top": "var(--seed-dimension-x3)",
      "padding-right": "var(--seed-dimension-x3)",
      "padding-left": "24px",
      "border-radius": "var(--seed-radius-r3)",
    });
    expect(box).toHaveTextContent("Box content");
    expect(ref.current).not.toBeNull();
    expect(Array.from(box.attributes).some(({ name }) => name.startsWith("react-ref-"))).toBe(true);

    fireEvent.tap(box);

    expect(onTap).toHaveBeenCalledTimes(1);
  });
});

describe("Box render scenarios", () => {
  const dualThread = { enableMainThread: true, enableBackgroundThread: true };

  afterEach(() => {
    setGlobalProps({});
  });

  function getPaddingBottom() {
    const box = getRenderedRoot().querySelector(".box-test") as HTMLElement;
    return box.style.getPropertyValue("padding-bottom");
  }

  it("provider insets change before and after a safe area prop is added", async () => {
    let setBottom!: (bottom: number) => void;
    let setPadding!: (padding: BoxProps["pb"]) => void;

    const Page = memo(function Page() {
      const [padding, set] = useState<BoxProps["pb"]>("x4");
      setPadding = set;
      return <Box className="box-test" pb={padding} />;
    });

    function Root() {
      const [bottom, set] = useState(0);
      setBottom = set;
      return (
        <SeedProvider safeAreaInsets={{ top: 47, right: 0, bottom, left: 0 }}>
          <Page />
        </SeedProvider>
      );
    }

    await expectRenderSnapshot(() => {
      render(<Root />, dualThread);
    }, "mount");
    await expectRenderSnapshot(() => act(() => setBottom(34)), "insets changed");
    expect(getPaddingBottom()).toBe("var(--seed-dimension-x4)");

    await expectRenderSnapshot(() => act(() => setPadding("safeArea")), "safe area prop added");
    expect(getPaddingBottom()).toBe("34px");

    await expectRenderSnapshot(
      () => act(() => setBottom(20)),
      "insets changed with a safe area prop",
    );
    expect(getPaddingBottom()).toBe("20px");
  });

  it.each([
    { pb: "x4", paddingBottom: "var(--seed-dimension-x4)" },
    { pb: "safeArea", paddingBottom: "34px" },
  ])("host global props change with pb=$pb", async ({ pb, paddingBottom }) => {
    setGlobalProps({ safeAreaInsetBottom: 0 });
    render(<Box className="box-test" pb={pb} />, dualThread);

    await expectRenderSnapshot(() => {
      act(() => {
        setGlobalProps({ safeAreaInsetBottom: 34 });
        emitGlobalPropsChanged();
      });
    }, "globalProps changed");
    expect(getPaddingBottom()).toBe(paddingBottom);
  });
});
