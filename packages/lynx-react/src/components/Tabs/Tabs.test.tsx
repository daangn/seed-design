import "@testing-library/jest-dom";
import * as actualReactLynx from "@lynx-js/react" with { rstest: "importActual" };
import * as React from "@lynx-js/react";
import { act, createEvent, fireEvent, render } from "@lynx-js/react/testing-library";
import { afterEach, describe, expect, it, rs } from "@rstest/core";
import type { uiMethodOptions } from "@lynx-js/types";

import * as Tabs from "./Tabs.namespace";
import * as ChipTabs from "../ChipTabs/ChipTabs.namespace";
import * as actualPressFeedback from "../../hooks/usePressFeedback" with { rstest: "importActual" };
import * as actualScaleFeedback from "../../hooks/useScaleFeedback" with { rstest: "importActual" };
import { AccessibilityElementScope } from "../../utils/accessibility";

const measurement = rs.hoisted(() => ({ enabled: false }));

rs.mock("@lynx-js/react", () => ({
  ...actualReactLynx,
  runOnMainThread: (...args: Parameters<typeof actualReactLynx.runOnMainThread>) =>
    measurement.enabled
      ? async () => ({ start: 0, end: 0 })
      : actualReactLynx.runOnMainThread(...args),
}));

// The test runtime overwrites the BG handler with the MT handler for the same layoutchange.
// Recipe tests drop only the MT measurement; headless geometry tests use real BG events.
rs.mock("../../hooks/useScaleFeedback", () => ({
  ...actualScaleFeedback,
  useScaleFeedback: (options: Parameters<typeof actualScaleFeedback.useScaleFeedback>[0]) => {
    const api = actualScaleFeedback.useScaleFeedback(options);

    const { "main-thread:bindlayoutchange": _layoutChange, ...targetProps } =
      api.scaleFeedbackTargetProps;

    return { ...api, scaleFeedbackTargetProps: targetProps };
  },
}));

rs.mock("../../hooks/usePressFeedback", () => ({
  ...actualPressFeedback,
  usePressFeedback: (options: Parameters<typeof actualPressFeedback.usePressFeedback>[0]) => {
    const api = actualPressFeedback.usePressFeedback(options);

    const { "main-thread:bindlayoutchange": _layoutChange, ...targetProps } =
      api.scaleFeedbackTargetProps;

    return { ...api, scaleFeedbackTargetProps: targetProps };
  },
}));

afterEach(() => {
  measurement.enabled = false;
  rs.restoreAllMocks();
});

function BasicTabs(props: {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}) {
  return (
    <Tabs.Root {...props}>
      <Tabs.List>
        <Tabs.Trigger value="one">첫 번째</Tabs.Trigger>
        <Tabs.Trigger value="two">두 번째</Tabs.Trigger>
        <Tabs.Indicator />
      </Tabs.List>
      <Tabs.Content value="one">첫 번째 콘텐츠</Tabs.Content>
      <Tabs.Content value="two">두 번째 콘텐츠</Tabs.Content>
    </Tabs.Root>
  );
}

function fireNativeEvent(
  element: Element,
  eventName: "layoutchange" | "scroll",
  detail: Record<string, number>,
) {
  const init = { eventType: "bindEvent", eventName, detail };
  const event = createEvent(`bindEvent:${eventName}`, element, init);
  Object.assign(event, init);
  lynxTestingEnv.switchToBackgroundThread();

  act(() => {
    element.dispatchEvent(event);
  });
}

describe("Tabs", () => {
  it.each([
    ["Tabs", Tabs, "seed-tabs"],
    ["ChipTabs", ChipTabs, "seed-chip-tabs"],
  ] as const)(
    "keeps %s trigger defaults inside a scope without warning",
    (name, Component, prefix) => {
      const warn = rs.spyOn(console, "warn");

      const { container } = render(
        <AccessibilityElementScope>
          <Component.Root defaultValue="one">
            <Component.List>
              <Component.Trigger value="one">{""}</Component.Trigger>
              <Component.Trigger value="two" accessibility-element>
                두 번째
              </Component.Trigger>
            </Component.List>
          </Component.Root>
        </AccessibilityElementScope>,
      );

      const triggers = container.querySelectorAll(`.${prefix}__trigger`);
      expect(triggers[0]).toHaveAttribute("accessibility-element", "true");
      expect(triggers[1]).toHaveAttribute("accessibility-element", "true");

      expect(
        warn.mock.calls.filter(
          ([message]) => typeof message === "string" && message.startsWith(`${name}Trigger:`),
        ),
      ).toHaveLength(0);
    },
  );

  it.each([
    ["Tabs", Tabs, "seed-tabs"],
    ["ChipTabs", ChipTabs, "seed-chip-tabs"],
  ] as const)(
    "exposes %s trigger names without duplicate label text",
    (_name, Component, prefix) => {
      const { container } = render(
        <Component.Root defaultValue="one">
          <Component.List>
            <Component.Trigger value="one" notification={<text>New</text>}>
              첫 번째
            </Component.Trigger>
            <Component.Trigger value="two">{2}</Component.Trigger>
          </Component.List>
        </Component.Root>,
      );

      const triggers = container.querySelectorAll(`.${prefix}__trigger`);
      expect(triggers[0]).toHaveAttribute("accessibility-label", "첫 번째");
      expect(triggers[0]).toHaveAttribute("accessibility-value", "selected");
      expect(triggers[1]).toHaveAttribute("accessibility-label", "2");

      for (const trigger of triggers) {
        expect(trigger).toHaveAttribute("flatten", "false");
        expect(trigger).toHaveAttribute("accessibility-element", "true");
        const label = trigger.querySelector(`.${prefix}__triggerLabel`);
        expect(label).toHaveAttribute("accessibility-element", "false");
        expect(label).toHaveAttribute("accessibility-elements-hidden", "true");
      }
    },
  );

  it.each([
    ["Tabs", Tabs, "seed-tabs"],
    ["ChipTabs", ChipTabs, "seed-chip-tabs"],
  ] as const)("preserves %s native accessibility overrides", (_name, Component, prefix) => {
    const { container } = render(
      <Component.Root defaultValue="one">
        <Component.List>
          <Component.Trigger
            value="one"
            flatten
            accessibility-label="다른 이름"
            accessibility-element={false}
            accessibility-value="사용자 값"
          >
            표시 이름
          </Component.Trigger>
        </Component.List>
      </Component.Root>,
    );

    const trigger = container.querySelector(`.${prefix}__trigger`);
    expect(trigger).toHaveAttribute("flatten", "true");
    expect(trigger).toHaveAttribute("accessibility-label", "다른 이름");
    expect(trigger).toHaveAttribute("accessibility-element", "false");
    expect(trigger).toHaveAttribute("accessibility-value", "사용자 값");
  });

  it.each([
    ["Tabs", Tabs],
    ["ChipTabs", ChipTabs],
  ] as const)("warns only for unnamed %s accessibility elements", (name, Component) => {
    const warn = rs.spyOn(console, "warn");

    function Subject({ accessible }: { accessible: boolean }) {
      return (
        <Component.Root defaultValue="one">
          <Component.List>
            <Component.Trigger value="one" accessibility-element={accessible}>
              {""}
            </Component.Trigger>
          </Component.List>
        </Component.Root>
      );
    }

    const { rerender } = render(<Subject accessible={false} />);

    expect(
      warn.mock.calls.filter(
        ([message]) => typeof message === "string" && message.startsWith(`${name}Trigger:`),
      ),
    ).toHaveLength(0);

    rerender(<Subject accessible />);

    expect(
      warn.mock.calls.filter(
        ([message]) => typeof message === "string" && message.startsWith(`${name}Trigger:`),
      ).length,
    ).toBeGreaterThan(0);
  });

  it("renders triggers inside the list content layout container", () => {
    const { container } = render(<BasicTabs defaultValue="one" />);
    const list = container.querySelector(".seed-tabs__list");
    const listContent = list?.querySelector(":scope > .seed-tabs__listContent");

    expect(listContent).not.toBeNull();
    expect(listContent?.querySelectorAll(".seed-tabs__trigger")).toHaveLength(2);
  });

  it.each([
    ["Tabs", Tabs, "seed-tabs"],
    ["ChipTabs", ChipTabs, "seed-chip-tabs"],
  ] as const)(
    "toggles safe-area expansion without resetting selection for %s",
    (_name, Component, prefix) => {
      measurement.enabled = true;

      const safeAreaStyle: React.ComponentProps<typeof Component.Root>["style"] &
        Record<"--seed-safe-area-left" | "--seed-safe-area-right", string> = {
        "--seed-safe-area-left": "84px",
        "--seed-safe-area-right": "0px",
      };

      function Subject({ extend }: { extend: boolean }) {
        return (
          <Component.Root defaultValue="one" extendSafeAreaX={extend} style={safeAreaStyle}>
            <Component.List>
              <Component.Trigger value="one">one</Component.Trigger>
              <Component.Trigger value="two">two</Component.Trigger>
            </Component.List>
            <Component.Content value="two">
              <text>Selected content</text>
            </Component.Content>
          </Component.Root>
        );
      }

      const { container, rerender } = render(<Subject extend={false} />);
      const root = container.querySelector(`.${prefix}__root`)!;
      const second = container.querySelectorAll(`.${prefix}__trigger`)[1];
      fireEvent.tap(second);
      expect(second).toHaveAttribute("accessibility-value", "selected");
      expect(root).not.toHaveClass(`${prefix}__root--extendSafeAreaX_true`);
      expect(container.querySelectorAll('[user-interaction-enabled="false"]')).toHaveLength(0);

      rerender(<Subject extend />);
      expect(root).toHaveClass(`${prefix}__root--extendSafeAreaX_true`);
      expect(second).toHaveAttribute("accessibility-value", "selected");

      expect(container.querySelector(`.${prefix}__content`)).toHaveClass(
        `${prefix}__content--extendSafeAreaX_true`,
      );

      const probes = container.querySelectorAll('[user-interaction-enabled="false"]');
      expect(probes).toHaveLength(2);

      for (const probe of probes) {
        expect(probe).toHaveStyle({ width: "0px", height: "0px", position: "absolute" });
        expect(probe).toHaveAttribute("accessibility-elements-hidden", "true");
      }

      expect(root).not.toHaveAttribute("extendSafeAreaX");

      rerender(<Subject extend={false} />);
      expect(second).toHaveAttribute("accessibility-value", "selected");
      expect(container.querySelectorAll('[user-interaction-enabled="false"]')).toHaveLength(0);
    },
  );

  it("lets user scroll props win while keeping the internal scroll state updated", async () => {
    measurement.enabled = true;
    const bindscroll = rs.fn();
    const offsets: number[] = [];
    const globals: unknown = lynxTestingEnv.backgroundThread.globalThis;

    if (!globals || typeof globals !== "object" || !("lynx" in globals)) {
      throw new Error("Expected background runtime.");
    }

    const runtime = {
      lynx: globals.lynx as {
        createSelectorQuery: () => {
          select: (selector: string) => {
            invoke: (options: uiMethodOptions) => { exec: () => void };
          };
        };
      },
    };

    const createSelectorQuery = runtime.lynx.createSelectorQuery;

    rs.spyOn(runtime.lynx, "createSelectorQuery").mockImplementation(() => {
      const query = createSelectorQuery();
      const select = query.select.bind(query);

      query.select = (selector) => {
        const node = select(selector);

        node.invoke = (options) => ({
          exec() {
            if (options.method === "scrollTo") offsets.push(Number(options.params?.["offset"]));
          },
        });

        return node;
      };

      return query;
    });

    function Subject({ value }: { value: string }) {
      return (
        <Tabs.Root value={value}>
          <Tabs.List bindscroll={bindscroll} scroll-bar-enable>
            <Tabs.Trigger value="one">one</Tabs.Trigger>
            <Tabs.Trigger value="two">two</Tabs.Trigger>
          </Tabs.List>
        </Tabs.Root>
      );
    }

    const { container, rerender } = render(<Subject value="one" />);
    const list = container.querySelector("scroll-view")!;
    const content = list.firstElementChild!;
    expect(list).toHaveAttribute("scroll-bar-enable");

    await act(async () => {
      fireNativeEvent(list, "layoutchange", { width: 100 });
      fireNativeEvent(content, "layoutchange", { width: 200 });

      for (const trigger of container.querySelectorAll('[accessibility-role-description="tab"]')) {
        fireNativeEvent(trigger, "layoutchange", { width: 100 });
      }

      fireNativeEvent(list, "scroll", { scrollLeft: 40, scrollWidth: 200 });
      await Promise.resolve();
    });

    expect(bindscroll).toHaveBeenCalledOnce();

    await act(async () => {
      rerender(<Subject value="two" />);
      await Promise.resolve();
    });

    expect(offsets).toContain(100);
  });

  it("keeps visible ChipTabs chips still by default and forwards native scrolling options", async () => {
    measurement.enabled = true;
    const offsets: number[] = [];
    const globals: unknown = lynxTestingEnv.backgroundThread.globalThis;

    if (!globals || typeof globals !== "object" || !("lynx" in globals)) {
      throw new Error("Expected background runtime.");
    }

    const runtime = {
      lynx: globals.lynx as {
        createSelectorQuery: () => {
          select: (selector: string) => {
            invoke: (options: uiMethodOptions) => { exec: () => void };
          };
        };
      },
    };

    const createSelectorQuery = runtime.lynx.createSelectorQuery;

    rs.spyOn(runtime.lynx, "createSelectorQuery").mockImplementation(() => {
      const query = createSelectorQuery();
      const select = query.select.bind(query);

      query.select = (selector) => {
        const node = select(selector);

        node.invoke = (options) => ({
          exec() {
            if (options.method === "scrollTo") offsets.push(Number(options.params?.["offset"]));
          },
        });

        return node;
      };

      return query;
    });

    function Chips({ scrollAlign }: { scrollAlign?: "start" | "nearest" }) {
      return (
        <ChipTabs.Root defaultValue="two">
          <ChipTabs.List scrollAlign={scrollAlign} fading-edge-length="20px">
            <ChipTabs.Trigger value="one">one</ChipTabs.Trigger>
            <ChipTabs.Trigger value="two">two</ChipTabs.Trigger>
            <ChipTabs.Trigger value="three">three</ChipTabs.Trigger>
          </ChipTabs.List>
        </ChipTabs.Root>
      );
    }

    const { container, rerender } = render(<Chips />);
    const list = container.querySelector("scroll-view")!;
    const content = list.firstElementChild!;
    expect(list).toHaveAttribute("fading-edge-length", "20px");

    await act(async () => {
      fireNativeEvent(list, "layoutchange", { width: 200 });
      fireNativeEvent(content, "layoutchange", { width: 316 });

      for (const trigger of container.querySelectorAll('[accessibility-role-description="tab"]')) {
        fireNativeEvent(trigger, "layoutchange", { width: 100 });
      }

      fireNativeEvent(list, "scroll", { scrollLeft: 20, scrollWidth: 316 });
      await Promise.resolve();
    });

    expect(offsets).toEqual([]);

    await act(async () => {
      rerender(<Chips scrollAlign="start" />);
      await Promise.resolve();
    });

    expect(offsets).toEqual([108]);
  });

  it("disables label and indicator transitions during the initial render", () => {
    const { container } = render(<BasicTabs defaultValue="two" />);
    const labels = container.querySelectorAll<HTMLElement>(".seed-tabs__triggerLabel");
    const indicator = container.querySelector<HTMLElement>(".seed-tabs__indicator");

    expect(indicator).toHaveClass("seed-tabs__indicator--transitionEnabled_false");
    expect(indicator?.style.transitionDuration).toBe("");

    for (const label of labels) {
      expect(label).toHaveClass("seed-tabs__triggerLabel--transitionEnabled_false");
      expect(label.style.transitionDuration).toBe("");
    }
  });

  it.each([
    ["Tabs", Tabs, "seed-tabs"],
    ["ChipTabs", ChipTabs, "seed-chip-tabs"],
  ] as const)("renders %s notification using its recipe layout", (_name, Component, prefix) => {
    const { container } = render(
      <Component.Root defaultValue="one">
        <Component.List>
          <Component.Trigger
            value="one"
            notification={
              <view data-testid="notification">
                <text>New</text>
              </view>
            }
          >
            Label
          </Component.Trigger>
        </Component.List>
      </Component.Root>,
    );

    const trigger = container.querySelector(`.${prefix}__trigger`)!;
    expect(trigger.firstElementChild).toHaveStyle({ position: "relative" });
    expect(trigger.querySelector(`.${prefix}__triggerLabel`)).toHaveTextContent("Label");
    const notification = trigger.querySelector('[data-testid="notification"]')!;

    if (prefix === "seed-chip-tabs") {
      expect(trigger.firstElementChild).toHaveStyle({ display: "flex", flexDirection: "row" });
      expect(notification.parentElement).toHaveAttribute("accessibility-elements-hidden", "true");

      expect(notification.parentElement?.previousElementSibling).toHaveClass(
        `${prefix}__triggerLabel`,
      );
    } else {
      expect(notification.previousElementSibling).toHaveClass(`${prefix}__triggerLabel`);
    }
  });

  it.each([
    ["Tabs", Tabs, "seed-tabs"],
    ["ChipTabs", ChipTabs, "seed-chip-tabs"],
  ] as const)(
    "maps %s selected and disabled state to recipe classes",
    (_name, Component, prefix) => {
      const { container } = render(
        <Component.Root defaultValue="one">
          <Component.List>
            <Component.Trigger value="one">one</Component.Trigger>
            <Component.Trigger value="two">two</Component.Trigger>
            <Component.Trigger value="three" disabled>
              three
            </Component.Trigger>
          </Component.List>
        </Component.Root>,
      );

      const triggers = container.querySelectorAll(`.${prefix}__trigger`);
      expect(triggers[0]).toHaveClass(`${prefix}__trigger--selected_true`);
      expect(triggers[2]).toHaveClass(`${prefix}__trigger--disabled_true`);
      fireEvent.tap(triggers[1]);
      expect(triggers[0]).toHaveClass(`${prefix}__trigger--selected_false`);
      expect(triggers[1]).toHaveClass(`${prefix}__trigger--selected_true`);
    },
  );

  it("enables transition recipe classes once all trigger widths are measured", () => {
    const { container } = render(<BasicTabs defaultValue="two" />);
    const triggers = container.querySelectorAll(".seed-tabs__trigger");
    fireNativeEvent(triggers[0], "layoutchange", { width: 80 });

    expect(container.querySelector(".seed-tabs__indicator")).toHaveClass(
      "seed-tabs__indicator--transitionEnabled_false",
    );

    fireNativeEvent(triggers[1], "layoutchange", { width: 100 });

    expect(container.querySelector(".seed-tabs__indicator")).not.toHaveClass(
      "seed-tabs__indicator--transitionEnabled_false",
    );

    for (const label of container.querySelectorAll(".seed-tabs__triggerLabel")) {
      expect(label).not.toHaveClass("seed-tabs__triggerLabel--transitionEnabled_false");
    }
  });

  it("hides the indicator with a recipe class until trigger widths are measured and keeps it shown on zero width", () => {
    const { container } = render(<BasicTabs defaultValue="two" />);
    const triggers = container.querySelectorAll(".seed-tabs__trigger");
    const indicator = () => container.querySelector(".seed-tabs__indicator");
    expect(indicator()).toHaveClass("seed-tabs__indicator--indicatorMeasured_false");
    expect(indicator()).not.toHaveStyle({ display: "none" });

    fireNativeEvent(triggers[0], "layoutchange", { width: 80 });
    fireNativeEvent(triggers[1], "layoutchange", { width: 100 });
    expect(indicator()).toHaveClass("seed-tabs__indicator--indicatorMeasured_true");

    // When an ancestor is hidden, the list reports width 0 before the triggers. A trigger width of 0 keeps the measured state.
    fireNativeEvent(container.querySelector("scroll-view")!, "layoutchange", { width: 0 });
    fireNativeEvent(triggers[0], "layoutchange", { width: 0 });
    fireNativeEvent(triggers[1], "layoutchange", { width: 0 });
    expect(indicator()).toHaveClass("seed-tabs__indicator--indicatorMeasured_true");
  });

  it("tags the root as a Rootage tablist and each trigger as a Rootage tab", () => {
    const { container } = render(<BasicTabs defaultValue="one" />);

    expect(container.querySelector(".seed-tabs__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:Tablist;layout=fill;size=small",
    );

    expect(container.querySelector(".seed-tabs__trigger")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:Tab;size=small",
    );
  });

  it("maps triggerLayout to the Rootage tablist layout and lets a consumer tag win", () => {
    function Subject({ tag }: { tag?: string }) {
      return (
        <Tabs.Root
          defaultValue="one"
          triggerLayout="hug"
          size="medium"
          ios-platform-accessibility-id={tag}
        >
          <Tabs.List>
            <Tabs.Trigger value="one">첫 번째</Tabs.Trigger>
          </Tabs.List>
        </Tabs.Root>
      );
    }

    const { container, rerender } = render(<Subject />);
    const root = () => container.querySelector(".seed-tabs__root");

    expect(root()).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:Tablist;layout=hug;size=medium",
    );

    expect(container.querySelector(".seed-tabs__trigger")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:Tab;size=medium",
    );

    rerender(<Subject tag="feed-tabs" />);
    expect(root()).toHaveAttribute("ios-platform-accessibility-id", "feed-tabs");
  });
});
