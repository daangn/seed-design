import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import * as React from "@lynx-js/react";
import { act, render, waitSchedule } from "@lynx-js/react/testing-library";
import type { MainThread } from "@lynx-js/types";
import { describe, expect, it } from "@rstest/core";

import type { LynxIconElementProps } from "../../types";
import { Icon, IconRequired, IconSlotProvider, InternalIcon, PrefixIcon, SuffixIcon } from "./Icon";

const TestIcon = React.forwardRef<
  MainThread.Element,
  LynxIconElementProps & { children?: React.ReactNode }
>((props, ref) => {
  const { children, ...nativeProps } = props;

  return (
    <image {...nativeProps} {...(ref ? { "main-thread:ref": ref } : {})}>
      {children}
    </image>
  );
});
TestIcon.displayName = "TestIcon";

const MulticolorTestIcon = React.forwardRef<
  MainThread.Element,
  LynxIconElementProps & { children?: React.ReactNode }
>((props, ref) => <TestIcon {...props} ref={ref} />);
MulticolorTestIcon.displayName = "MulticolorTestIcon";
Object.assign(MulticolorTestIcon, {
  [Symbol.for("@seed-design/multicolor-icon")]: true,
});

function getSourceAndImage() {
  const source = elementTree.root?.querySelector<HTMLElement>("view");
  const image = source?.querySelector<HTMLElement>("image");

  if (!source || !image) {
    throw new Error("Expected icon source and image elements to exist.");
  }

  return { source, image };
}

function installMainThreadStyleMocks(getComputedColor: () => string) {
  let nextFrameId = 1;
  const frames = new Map<number, FrameRequestCallback>();

  lynxTestingEnv.mainThread.globalThis["SystemInfo"] = {
    ...SystemInfo,
    lynxSdkVersion: "3.5",
  };
  lynxTestingEnv.mainThread.globalThis["__GetComputedStyleByKey"] = getComputedColor;
  lynxTestingEnv.mainThread.globalThis["requestAnimationFrame"] = (
    callback: FrameRequestCallback,
  ) => {
    const frameId = nextFrameId;
    nextFrameId += 1;
    frames.set(frameId, callback);
    return frameId;
  };
  lynxTestingEnv.mainThread.globalThis["cancelAnimationFrame"] = (frameId: number) => {
    frames.delete(frameId);
  };

  const runNextFrame = (timestamp = 16) => {
    const nextFrame = frames.entries().next().value;
    if (!nextFrame) {
      throw new Error("Expected a scheduled animation frame.");
    }

    const [frameId, callback] = nextFrame;
    frames.delete(frameId);
    lynxTestingEnv.switchToMainThread();
    act(() => {
      callback(timestamp);
    });
    lynxTestingEnv.switchToBackgroundThread();
  };

  return { frames, runNextFrame };
}

describe("InternalIcon", () => {
  it("reads the updated computed color after dependency changes", async () => {
    let computedColor = "rgb(134, 139, 148)";
    const { frames, runNextFrame } = installMainThreadStyleMocks(() => computedColor);

    const renderIcon = (dependency: string) => (
      <InternalIcon icon={<TestIcon />} className={dependency} deps={[dependency]} />
    );
    const { rerender } = render(renderIcon("unchecked"), {
      enableMainThread: true,
      enableBackgroundThread: true,
    });
    await waitSchedule();

    const { image } = getSourceAndImage();

    rerender(renderIcon("checked"));
    await waitSchedule();

    expect(frames.size).toBe(1);
    // The immediate read uses the old native style; the next frame must refresh it.
    expect(image.getAttribute("tint-color")).toBe("rgb(134, 139, 148)");
    computedColor = "rgb(255, 102, 0)";
    runNextFrame();

    expect(image.getAttribute("tint-color")).toBe("rgb(255, 102, 0)");
  });

  it("coalesces pending frame syncs across rapid dependency changes", async () => {
    let computedColor = "rgb(134, 139, 148)";
    const { frames, runNextFrame } = installMainThreadStyleMocks(() => computedColor);
    const renderIcon = (dependency: string) => (
      <InternalIcon icon={<TestIcon />} className={dependency} deps={[dependency]} />
    );
    const { rerender } = render(renderIcon("unchecked"), {
      enableMainThread: true,
      enableBackgroundThread: true,
    });
    await waitSchedule();

    rerender(renderIcon("checked"));
    await waitSchedule();
    rerender(renderIcon("unchecked-again"));
    await waitSchedule();

    expect(frames.size).toBe(1);

    computedColor = "rgb(73, 80, 88)";
    runNextFrame();

    expect(getSourceAndImage().image.getAttribute("tint-color")).toBe("rgb(73, 80, 88)");
  });
});

describe("PrefixIcon", () => {
  it("does not tint marked multicolor icons", async () => {
    const { frames } = installMainThreadStyleMocks(() => "rgb(31, 35, 40)");

    render(<PrefixIcon icon={<MulticolorTestIcon />} />, {
      enableMainThread: true,
      enableBackgroundThread: true,
    });
    await waitSchedule();

    expect(frames.size).toBe(0);
    expect(getSourceAndImage().image.getAttribute("tint-color")).toBeNull();
  });
});

describe("icon recipe ownership", () => {
  it.each([
    [Icon, "icon", "seed-icon"],
    [PrefixIcon, "prefixIcon", "seed-prefix-icon"],
    [SuffixIcon, "suffixIcon", "seed-suffix-icon"],
  ] as const)("keeps fallback styles exclusive to unbound %s", (Component, slot, baseClass) => {
    const { container, rerender } = render(<Component icon={<TestIcon />} />);
    expect(container.querySelector(`.${baseClass}`)).not.toBeNull();
    rerender(
      <IconSlotProvider value={{ classNames: { [slot]: "test-recipe-icon" }, deps: [] }}>
        <Component style={{ width: "28px" }} className="user-icon" icon={<TestIcon />} />
      </IconSlotProvider>,
    );
    const wrapper = container.querySelector(".test-recipe-icon")!;
    expect(wrapper.classList.contains(`${baseClass}-slot`)).toBe(true);
    expect(wrapper.classList.contains("user-icon")).toBe(true);
    expect(wrapper.classList.contains(baseClass)).toBe(false);
    expect(wrapper.getAttribute("style")).toContain("28px");
  });

  it("applies Icon size and color below the user style", () => {
    const { container } = render(
      <Icon size={28} color="#2475e8" style={{ height: "30px" }} icon={<TestIcon />} />,
    );
    const style = container.querySelector("view")!.getAttribute("style");
    expect(style).toContain("width: 28px");
    expect(style).toContain("height: 30px");
    expect(style).toContain("color: rgb(36, 117, 232)");
  });
});

describe("icon accessibility", () => {
  it.each([
    ["Icon", Icon],
    ["PrefixIcon", PrefixIcon],
    ["SuffixIcon", SuffixIcon],
  ] as const)("hides the %s wrapper from assistive technology", (_name, Component) => {
    const { container } = render(<Component icon={<TestIcon />} />);

    expect(container.querySelector("view")?.getAttribute("accessibility-elements-hidden")).toBe(
      "true",
    );
  });
});

describe("IconRequired", () => {
  it("rejects an icon-only consumer nested in another icon-only consumer", () => {
    expect(() => {
      render(
        <IconRequired enabled>
          <Icon icon={<TestIcon />} />
          <IconRequired enabled>
            <Icon icon={<TestIcon />} />
          </IconRequired>
        </IconRequired>,
      );
    }).toThrow();
  });

  it("does not guard icon count when disabled", () => {
    const { container } = render(
      <IconRequired enabled={false}>
        <Icon icon={<TestIcon />} />
        <Icon icon={<TestIcon />} />
      </IconRequired>,
    );

    expect(container.querySelectorAll("image")).toHaveLength(2);
  });
});

// This checks generated CSS cascade only; native state/theme invalidation is verified separately.
describe("generated icon CSS import order", () => {
  const { JSDOM } = createRequire(`${process.cwd()}/package.json`)("jsdom") as {
    JSDOM: new (html: string) => { window: Window & typeof globalThis };
  };
  const base = readFileSync("../lynx-css/base.css", "utf8");
  const recipe = readFileSync("../lynx-css/recipes/callout.css", "utf8");

  // jsdom resolves var() in computed styles, so compare against a probe that uses the expected value.
  function resolved(dom: { window: Window }, property: string, value: string) {
    const probe = dom.window.document.createElement("span");
    probe.style.setProperty(property, value);
    dom.window.document.body.append(probe);
    return dom.window.getComputedStyle(probe).getPropertyValue(property);
  }

  it("keeps the legacy standalone fallback selectors", () => {
    const dom = new JSDOM(
      `<style>${base}</style><body style="color: rgb(1, 2, 3)"><div class="seed-suffix-icon" style="--seed-suffix-icon-size: 20px"></div></body>`,
    );
    const style = dom.window.getComputedStyle(dom.window.document.querySelector("div")!);
    expect(style.width).toBe("20px");
    expect(style.height).toBe("20px");
    expect(style.color).toBe("rgb(1, 2, 3)");
    dom.window.close();
  });

  it.each(["base-first", "recipe-first"])("preserves Callout slot styles with %s", (order) => {
    const dom = new JSDOM(`<style>${order === "base-first" ? base + recipe : recipe + base}</style>
      <div class="seed-suffix-icon-slot seed-callout__suffixIcon seed-callout__suffixIcon--tone_neutral"></div>`);
    const icon = dom.window.document.querySelector("div")!;
    const style = dom.window.getComputedStyle(icon);
    expect(style.width).toBe(resolved(dom, "width", "var(--seed-dimension-x4)"));
    expect(style.height).toBe(resolved(dom, "height", "var(--seed-dimension-x4)"));
    expect(style.color).toBe(resolved(dom, "color", "var(--seed-color-fg-neutral)"));
    expect(style.flexShrink).toBe("0");
    dom.window.close();
  });
});
