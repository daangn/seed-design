import "@testing-library/jest-dom";
import { createEvent, fireEvent, render, waitSchedule } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { afterEach, beforeEach, describe, expect, it, rs } from "@rstest/core";

import * as Tabs from "./Tabs.namespace.js";
import { useTabsContext } from "./useTabsContext.js";
import { useTabsIndicator } from "./useTabsIndicator.js";

// dual-thread render는 이후 single-thread render의 ref 식별자와 섞이므로 별도 파일에서 실행한다.

function fireBindEvent(element: Element, eventName: string, detail: unknown) {
  const init = { eventType: "bindEvent", eventName, detail };
  const event = createEvent(`bindEvent:${eventName}`, element, init);
  Object.assign(event, init);
  fireEvent(element, event);
}

function getTrigger(container: HTMLElement, label: string) {
  const trigger = container.querySelector<HTMLElement>(
    `[accessibility-role-description="tab"][accessibility-label="${label}"]`,
  );
  if (!trigger) throw new Error(`Expected trigger for ${label} to exist.`);
  return trigger;
}

function getProbeState(container: HTMLElement, testId: string): unknown {
  const probe = container.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
  if (!probe) throw new Error("Expected state probe.");
  return JSON.parse(probe.textContent ?? "null");
}

function ContextProbe() {
  const { value, visualValue } = useTabsContext();
  return <text data-testid="context">{JSON.stringify({ value, visualValue })}</text>;
}

function IndicatorProbe() {
  const { indicatorProps, transitionsEnabled } = useTabsIndicator();
  return (
    <text data-testid="indicator-style">
      {JSON.stringify({ style: indicatorProps.style, transitionsEnabled })}
    </text>
  );
}

beforeEach(() => {
  // ReactLynx는 첫 렌더 중 UI method를 render 끝으로 미루고 Testing Library의 NodesRef로 실행한다.
  // 그 NodesRef.invoke는 구현되지 않아 throw하므로 기기처럼 아무 일도 하지 않게 둔다.
  const nodesRefPrototype = Object.getPrototypeOf(lynx.createSelectorQuery().selectUniqueID(0));
  rs.spyOn(nodesRefPrototype, "invoke").mockImplementation(() => ({ exec: () => {} }));
});

afterEach(() => {
  rs.restoreAllMocks();
});

describe("Tabs headless main-thread indicator", () => {
  it("keeps measured, selected and settled indicator geometry consistent with main-thread offsets", async () => {
    const onSettle = rs.fn();
    const { container, getByTestId } = render(
      <Tabs.Root defaultValue="two">
        <Tabs.List>
          <Tabs.Trigger value="one">one</Tabs.Trigger>
          <Tabs.Trigger value="two">two</Tabs.Trigger>
          <Tabs.Indicator data-testid="indicator" />
        </Tabs.List>
        <Tabs.Carousel swipeable onSettle={onSettle}>
          <Tabs.CarouselCamera>
            <Tabs.Content value="one">
              <text>One</text>
            </Tabs.Content>
            <Tabs.Content value="two">
              <text>Two</text>
            </Tabs.Content>
          </Tabs.CarouselCamera>
        </Tabs.Carousel>
        <IndicatorProbe />
        <ContextProbe />
      </Tabs.Root>,
      { enableMainThread: true, enableBackgroundThread: true },
    );
    await waitSchedule();
    expect(getProbeState(container, "indicator-style")).toEqual({
      style: { transform: "translateX(0px)", width: "0px" },
      transitionsEnabled: false,
    });

    fireBindEvent(getTrigger(container, "one"), "layoutchange", { width: 80, left: 999 });
    fireBindEvent(getTrigger(container, "two"), "layoutchange", { width: 100, left: 999 });
    await waitSchedule();
    const secondStyle = { transform: "translateX(80px)", width: "100px" };
    expect(getProbeState(container, "indicator-style")).toEqual({
      style: secondStyle,
      transitionsEnabled: true,
    });
    expect(getTrigger(container, "two")).toHaveAttribute("accessibility-value", "selected");

    await expectRenderSnapshot(() => fireEvent.tap(getTrigger(container, "one")), "select one");
    const firstStyle = { transform: "translateX(0px)", width: "80px" };
    expect(getProbeState(container, "indicator-style")).toEqual({
      style: firstStyle,
      transitionsEnabled: true,
    });

    const indicator = getByTestId("indicator");
    const pager = container.querySelector("viewpager")!;
    // 실제 MT setter 입력을 관찰하고 원래 setter도 실행한다.
    const addInlineStyle = rs.spyOn(lynxTestingEnv.mainThread.globalThis, "__AddInlineStyle");
    try {
      // drag 중 indicator는 Main Thread에서만 움직인다. background 렌더·commit이 없어야 한다.
      await expectRenderSnapshot(
        () => fireBindEvent(pager, "offsetchange", { offset: 0.5 }),
        "drag offset",
      );
      expect(addInlineStyle.mock.calls).toEqual([
        [indicator, "transform", "translateX(40px)"],
        [indicator, "width", "90px"],
        [indicator, "transition-duration", "0s"],
      ]);
      expect(getProbeState(container, "indicator-style")).toEqual({
        style: firstStyle,
        transitionsEnabled: true,
      });
      expect(getProbeState(container, "context")).toEqual({ value: "one", visualValue: "one" });

      fireBindEvent(pager, "willchange", { index: 1, isDragged: true });
      await waitSchedule();
      addInlineStyle.mockClear();
      fireBindEvent(pager, "offsetchange", { offset: 1 });
      await waitSchedule();
      expect(addInlineStyle.mock.calls).toEqual([
        [indicator, "transform", secondStyle.transform],
        [indicator, "width", secondStyle.width],
        [indicator, "transition-duration", undefined],
      ]);
      fireBindEvent(pager, "change", { index: 1, isDragged: true });
      await waitSchedule();
      expect(getProbeState(container, "indicator-style")).toEqual({
        style: secondStyle,
        transitionsEnabled: true,
      });
      expect(getProbeState(container, "context")).toEqual({ value: "two", visualValue: "two" });
      expect(onSettle).toHaveBeenCalledTimes(1);
    } finally {
      addInlineStyle.mockRestore();
    }
  });

  it("keeps indicator and visual selection in sync when a fast swipe fires willchange without changing pages", async () => {
    const { container, getByTestId } = render(
      <Tabs.Root defaultValue="two">
        <Tabs.List>
          <Tabs.Trigger value="one">one</Tabs.Trigger>
          <Tabs.Trigger value="two">two</Tabs.Trigger>
          <Tabs.Trigger value="three">three</Tabs.Trigger>
          <Tabs.Indicator data-testid="indicator" />
        </Tabs.List>
        <Tabs.Carousel swipeable>
          <Tabs.CarouselCamera>
            <Tabs.Content value="one">
              <text>One</text>
            </Tabs.Content>
            <Tabs.Content value="two">
              <text>Two</text>
            </Tabs.Content>
            <Tabs.Content value="three">
              <text>Three</text>
            </Tabs.Content>
          </Tabs.CarouselCamera>
        </Tabs.Carousel>
        <IndicatorProbe />
        <ContextProbe />
      </Tabs.Root>,
      { enableMainThread: true, enableBackgroundThread: true },
    );
    await waitSchedule();
    fireBindEvent(getTrigger(container, "one"), "layoutchange", { width: 80, left: 0 });
    fireBindEvent(getTrigger(container, "two"), "layoutchange", { width: 100, left: 80 });
    fireBindEvent(getTrigger(container, "three"), "layoutchange", { width: 120, left: 180 });
    await waitSchedule();

    const secondStyle = { transform: "translateX(80px)", width: "100px" };
    const indicator = getByTestId("indicator");
    const pager = container.querySelector("viewpager");
    if (!pager) throw new Error("Expected viewpager to exist.");
    const addInlineStyle = rs.spyOn(lynxTestingEnv.mainThread.globalThis, "__AddInlineStyle");
    const setInlineStyles = rs.spyOn(lynxTestingEnv.mainThread.globalThis, "__SetInlineStyles");
    try {
      // 빠른 스와이프로 willchange가 발생했지만 페이지가 넘어가지 않고 되돌아온 상황이다.
      fireBindEvent(pager, "offsetchange", { offset: 1.15 });
      fireBindEvent(pager, "willchange", { index: 2, isDragged: true });
      await waitSchedule();

      addInlineStyle.mockClear();
      fireBindEvent(pager, "offsetchange", { offset: 1.00002 });
      fireEvent.touchend(pager, {});
      await waitSchedule();

      expect(addInlineStyle.mock.calls).toEqual([
        [indicator, "transform", secondStyle.transform],
        [indicator, "width", secondStyle.width],
        [indicator, "transition-duration", undefined],
      ]);
      expect(setInlineStyles.mock.calls.filter(([element]) => element === indicator)).toHaveLength(
        0,
      );
      expect(getProbeState(container, "indicator-style")).toEqual({
        style: secondStyle,
        transitionsEnabled: true,
      });
      expect(getProbeState(container, "context")).toEqual({ value: "two", visualValue: "two" });
    } finally {
      addInlineStyle.mockRestore();
      setInlineStyles.mockRestore();
    }
  });

  it("previews visual selection across the midpoint without overwriting indicator style and reverts on cancel", async () => {
    const { container, getByTestId } = render(
      <Tabs.Root defaultValue="two">
        <Tabs.List>
          <Tabs.Trigger value="one">one</Tabs.Trigger>
          <Tabs.Trigger value="two">two</Tabs.Trigger>
          <Tabs.Trigger value="three">three</Tabs.Trigger>
          <Tabs.Indicator data-testid="indicator" />
        </Tabs.List>
        <Tabs.Carousel swipeable>
          <Tabs.CarouselCamera>
            <Tabs.Content value="one">
              <text>One</text>
            </Tabs.Content>
            <Tabs.Content value="two">
              <text>Two</text>
            </Tabs.Content>
            <Tabs.Content value="three">
              <text>Three</text>
            </Tabs.Content>
          </Tabs.CarouselCamera>
        </Tabs.Carousel>
        <IndicatorProbe />
        <ContextProbe />
      </Tabs.Root>,
      { enableMainThread: true, enableBackgroundThread: true },
    );
    await waitSchedule();
    fireBindEvent(getTrigger(container, "one"), "layoutchange", { width: 80, left: 0 });
    fireBindEvent(getTrigger(container, "two"), "layoutchange", { width: 100, left: 80 });
    fireBindEvent(getTrigger(container, "three"), "layoutchange", { width: 120, left: 180 });
    await waitSchedule();

    const secondStyle = { transform: "translateX(80px)", width: "100px" };
    const indicator = getByTestId("indicator");
    const pager = container.querySelector("viewpager");
    if (!pager) throw new Error("Expected viewpager to exist.");
    const addInlineStyle = rs.spyOn(lynxTestingEnv.mainThread.globalThis, "__AddInlineStyle");
    const setInlineStyles = rs.spyOn(lynxTestingEnv.mainThread.globalThis, "__SetInlineStyles");
    try {
      fireBindEvent(pager, "offsetchange", { offset: 1.6 });
      await waitSchedule();
      expect(getProbeState(container, "context")).toEqual({
        value: "two",
        visualValue: "three",
      });
      expect(getProbeState(container, "indicator-style")).toEqual({
        style: secondStyle,
        transitionsEnabled: true,
      });
      expect(setInlineStyles.mock.calls.filter(([element]) => element === indicator)).toHaveLength(
        0,
      );

      addInlineStyle.mockClear();
      fireBindEvent(pager, "offsetchange", { offset: 1.4 });
      fireBindEvent(pager, "offsetchange", { offset: 1 });
      await waitSchedule();
      expect(getProbeState(container, "context")).toEqual({
        value: "two",
        visualValue: "two",
      });
      expect(addInlineStyle.mock.calls.slice(-3)).toEqual([
        [indicator, "transform", secondStyle.transform],
        [indicator, "width", secondStyle.width],
        [indicator, "transition-duration", undefined],
      ]);

      addInlineStyle.mockClear();
      fireBindEvent(pager, "offsetchange", { offset: -0.15 });
      await waitSchedule();
      expect(addInlineStyle.mock.calls).toEqual([
        [indicator, "transform", "translateX(0px)"],
        [indicator, "width", "80px"],
        [indicator, "transition-duration", undefined],
      ]);

      addInlineStyle.mockClear();
      fireBindEvent(pager, "offsetchange", { offset: 2.15 });
      await waitSchedule();
      expect(addInlineStyle.mock.calls).toEqual([
        [indicator, "transform", "translateX(180px)"],
        [indicator, "width", "120px"],
        [indicator, "transition-duration", undefined],
      ]);
    } finally {
      addInlineStyle.mockRestore();
      setInlineStyles.mockRestore();
    }
  });

  it("clears stale drag preview and re-syncs visual index when a leading page is removed", async () => {
    function DynamicPagesTabs({ disableFirst }: { disableFirst: boolean }) {
      return (
        <Tabs.Root defaultValue="three">
          <Tabs.List>
            <Tabs.Trigger value="one" disabled={disableFirst}>
              one
            </Tabs.Trigger>
            <Tabs.Trigger value="two">two</Tabs.Trigger>
            <Tabs.Trigger value="three">three</Tabs.Trigger>
            <Tabs.Indicator data-testid="indicator" />
          </Tabs.List>
          <Tabs.Carousel swipeable>
            <Tabs.CarouselCamera>
              <Tabs.Content value="one">
                <text>One</text>
              </Tabs.Content>
              <Tabs.Content value="two">
                <text>Two</text>
              </Tabs.Content>
              <Tabs.Content value="three">
                <text>Three</text>
              </Tabs.Content>
            </Tabs.CarouselCamera>
          </Tabs.Carousel>
          <ContextProbe />
        </Tabs.Root>
      );
    }

    const { container, rerender } = render(<DynamicPagesTabs disableFirst={false} />, {
      enableMainThread: true,
      enableBackgroundThread: true,
    });
    await waitSchedule();
    fireBindEvent(getTrigger(container, "one"), "layoutchange", { width: 80, left: 0 });
    fireBindEvent(getTrigger(container, "two"), "layoutchange", { width: 100, left: 80 });
    fireBindEvent(getTrigger(container, "three"), "layoutchange", { width: 120, left: 180 });
    await waitSchedule();

    const pager = container.querySelector("viewpager");
    if (!pager) throw new Error("Expected viewpager to exist.");

    // 페이지 three(index 2)에서 two(index 1) 쪽으로 드래그해 미리보기 상태(visualIndex=1, two)에 진입한다.
    fireBindEvent(pager, "offsetchange", { offset: 1.4 });
    await waitSchedule();
    expect(getProbeState(container, "context")).toEqual({
      value: "three",
      visualValue: "two",
    });

    // 앞쪽 페이지 one이 제거되면 three가 index 1이 된다. 이전 미리보기(two)는 지워지고
    // 같은 숫자 index 1의 정착 offsetchange가 와도 현재 페이지 목록 기준으로 다시 동기화된다.
    rerender(<DynamicPagesTabs disableFirst />);
    await waitSchedule();
    expect(getProbeState(container, "context")).toEqual({
      value: "three",
      visualValue: "three",
    });

    fireBindEvent(pager, "offsetchange", { offset: 1 });
    await waitSchedule();
    expect(getProbeState(container, "context")).toEqual({
      value: "three",
      visualValue: "three",
    });

    // 이후 새 index 0(two)으로 드래그하면 정상적으로 미리보기된다.
    fireBindEvent(pager, "offsetchange", { offset: 0.4 });
    await waitSchedule();
    expect(getProbeState(container, "context")).toEqual({
      value: "three",
      visualValue: "two",
    });
  });

  it("preserves drag preview when trigger items change without changing pagerValues", async () => {
    function ExtraTriggerTabs({ extraDisabled }: { extraDisabled: boolean }) {
      return (
        <Tabs.Root defaultValue="one">
          <Tabs.List>
            <Tabs.Trigger value="one">one</Tabs.Trigger>
            <Tabs.Trigger value="two">two</Tabs.Trigger>
            <Tabs.Trigger value="extra" disabled={extraDisabled}>
              extra
            </Tabs.Trigger>
            <Tabs.Indicator data-testid="indicator" />
          </Tabs.List>
          <Tabs.Carousel swipeable>
            <Tabs.CarouselCamera>
              <Tabs.Content value="one">
                <text>One</text>
              </Tabs.Content>
              <Tabs.Content value="two">
                <text>Two</text>
              </Tabs.Content>
            </Tabs.CarouselCamera>
          </Tabs.Carousel>
          <ContextProbe />
        </Tabs.Root>
      );
    }

    const { container, rerender } = render(<ExtraTriggerTabs extraDisabled={false} />, {
      enableMainThread: true,
      enableBackgroundThread: true,
    });
    await waitSchedule();
    fireBindEvent(getTrigger(container, "one"), "layoutchange", { width: 80, left: 0 });
    fireBindEvent(getTrigger(container, "two"), "layoutchange", { width: 100, left: 80 });
    fireBindEvent(getTrigger(container, "extra"), "layoutchange", { width: 60, left: 180 });
    await waitSchedule();

    const pager = container.querySelector("viewpager");
    if (!pager) throw new Error("Expected viewpager to exist.");

    fireBindEvent(pager, "offsetchange", { offset: 0.6 });
    await waitSchedule();
    expect(getProbeState(container, "context")).toEqual({
      value: "one",
      visualValue: "two",
    });

    // carousel 페이지 목록(pagerValues)에 영향이 없는 trigger 변경은 진행 중인 미리보기를 지우지 않는다.
    rerender(<ExtraTriggerTabs extraDisabled />);
    await waitSchedule();
    expect(getProbeState(container, "context")).toEqual({
      value: "one",
      visualValue: "two",
    });

    fireBindEvent(pager, "offsetchange", { offset: 0.8 });
    await waitSchedule();
    expect(getProbeState(container, "context")).toEqual({
      value: "one",
      visualValue: "two",
    });
  });
});
