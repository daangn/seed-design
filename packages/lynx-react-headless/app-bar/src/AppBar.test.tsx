import "@testing-library/jest-dom";
import type { ReactElement } from "@lynx-js/react";
import { act, createEvent, fireEvent, render, renderHook } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { afterEach, describe, expect, it, rs } from "@rstest/core";
import { AppBar, useAppBar, useAppBarContext } from "./index.js";

interface TestLynxGlobal {
  lynx?: { __globalProps?: { safeAreaInsetTop?: number } };
  lynxTestingEnv?: {
    backgroundThread: { globalThis: TestLynxGlobal };
    mainThread: { globalThis: TestLynxGlobal };
  };
}

function setSafeAreaInsetTop(safeAreaInsetTop: number | undefined) {
  const self = globalThis as TestLynxGlobal;
  const env = self.lynxTestingEnv;
  for (const global of [self, env?.backgroundThread.globalThis, env?.mainThread.globalThis]) {
    if (!global) continue;
    global.lynx = { ...global.lynx, __globalProps: { safeAreaInsetTop } };
  }
}

function node(selector: string): HTMLElement {
  const result = elementTree.root?.querySelector<HTMLElement>(selector);
  if (!result) throw new Error(`Missing ${selector}`);
  return result;
}

function Probe() {
  const { safeAreaInsetTop, centeredTitlePaddingX } = useAppBarContext();
  return <text className="probe">{`top=${safeAreaInsetTop} x=${centeredTitlePaddingX}`}</text>;
}

describe("AppBar headless", () => {
  it("does not render when the narrower slot changes, but remembers its width", () => {
    const renders = rs.fn();
    const { result } = renderHook(() => {
      renders();
      return useAppBar();
    });
    act(() => result.current.setLeftWidth(80));
    renders.mockClear();
    act(() => result.current.setRightWidth(40));
    expect(renders).not.toHaveBeenCalled();
    expect(result.current.centeredTitlePaddingX).toBe("80px");
    act(() => result.current.setLeftWidth(20));
    expect(result.current.centeredTitlePaddingX).toBe("40px");
  });

  afterEach(() => {
    setSafeAreaInsetTop(undefined);
  });

  it("provides the host safe area without applying layout styles", () => {
    setSafeAreaInsetTop(47);

    render(
      <AppBar.Root className="root">
        <Probe />
      </AppBar.Root>,
    );

    expect(node(".probe")).toHaveTextContent("top=47px x=0px");
    expect(node(".root").getAttribute("style")).toBeNull();
  });

  it("uses the wider valid side width and calls the caller layout handler", () => {
    const onLeftLayout = rs.fn();
    render(
      <AppBar.Root>
        <AppBar.Left className="left" bindlayoutchange={onLeftLayout} />
        <Probe />
        <AppBar.Right className="right" />
      </AppBar.Root>,
    );

    act(() => {
      fireEvent.layoutchange(node(".left"), { detail: { width: 48 } });
      fireEvent.layoutchange(node(".right"), { width: 72 });
    });
    expect(node(".probe")).toHaveTextContent("x=72px");
    expect(onLeftLayout).toHaveBeenCalledTimes(1);

    act(() => {
      fireEvent.layoutchange(node(".left"), { width: 96 });
      fireEvent.layoutchange(node(".right"), { width: Number.NaN });
    });
    expect(node(".probe")).toHaveTextContent("x=96px");

    act(() => {
      fireEvent.layoutchange(node(".left"), { width: -10 });
    });
    expect(node(".probe")).toHaveTextContent("x=72px");
  });

  it("exposes icon buttons as labelled native buttons", () => {
    render(
      <AppBar.Root>
        <AppBar.IconButton className="back" accessibility-label="뒤로" />
        <AppBar.IconButton
          className="decorative"
          accessibility-element={false}
          accessibility-traits="none"
        />
      </AppBar.Root>,
    );

    expect(node(".back")).toHaveAttribute("accessibility-element", "true");
    expect(node(".back")).toHaveAttribute("accessibility-traits", "button");
    expect(node(".back")).toHaveAttribute("accessibility-label", "뒤로");
    expect(node(".decorative")).toHaveAttribute("accessibility-element", "false");
    expect(node(".decorative")).toHaveAttribute("accessibility-traits", "none");
  });

  it("rejects side slots outside Root", () => {
    rs.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<AppBar.Left />)).toThrow();
  });
});

// 렌더·commit 수를 스냅숏으로 남긴다. 기기처럼 두 thread로 렌더하고 mount는 hydration까지 잰다.
describe("AppBar render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  function fireLayoutChange(element: Element, width: number) {
    const init = { eventType: "bindEvent", eventName: "layoutchange", detail: { width } };
    const event = createEvent("bindEvent:layoutchange", element, init);
    Object.assign(event, init);
    fireEvent(element, event);
  }

  function Example() {
    return (
      <AppBar.Root>
        <AppBar.Left className="left">
          <AppBar.IconButton accessibility-label="뒤로" />
        </AppBar.Left>
        <AppBar.Main>
          <Probe />
        </AppBar.Main>
        <AppBar.Right className="right" />
      </AppBar.Root>
    );
  }

  async function mount(ui: ReactElement) {
    let view!: ReturnType<typeof render>;
    await expectRenderSnapshot(() => {
      view = render(ui, threads);
    }, "mount");
    return view;
  }

  it("side layout", async () => {
    const view = await mount(<Example />);
    await expectRenderSnapshot(() => view.rerender(<Example />), "rerender");
    await expectRenderSnapshot(() => fireLayoutChange(node(".left"), 48), "left layout");
    expect(node(".probe")).toHaveTextContent("x=48px");
    await expectRenderSnapshot(() => fireLayoutChange(node(".left"), 48), "same left layout");
    await expectRenderSnapshot(() => fireLayoutChange(node(".right"), 24), "narrower right layout");
    expect(node(".probe")).toHaveTextContent("x=48px");
    await expectRenderSnapshot(() => fireLayoutChange(node(".right"), 72), "wider right layout");
    expect(node(".probe")).toHaveTextContent("x=72px");
  });
});
