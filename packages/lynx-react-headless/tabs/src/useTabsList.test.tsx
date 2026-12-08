import * as actualReactLynx from "@lynx-js/react" with { rstest: "importActual" };
import * as React from "@lynx-js/react";
import { act, createEvent, render } from "@lynx-js/react/testing-library";
import type { NodesRef, uiMethodOptions } from "@lynx-js/types";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect, it, rs } from "@rstest/core";
import * as Tabs from "./Tabs.namespace.js";
import { useTabsList } from "./useTabsList.js";

const measure = rs.hoisted(() =>
  rs.fn(async () => ({
    start: 16,
    end: 16,
    viewportStart: 84,
    viewportEnd: 0,
  })),
);

rs.mock("@lynx-js/react", () => ({
  ...actualReactLynx,
  runOnMainThread: () => measure,
}));

it("remeasures changed inset expressions without looping on inline hook options", async () => {
  function List({ start, end }: { start: string; end: string }) {
    // Direct hook consumers commonly create options during each render.
    const api = useTabsList({ viewportInsets: { start, end } });
    return <scroll-view {...api.listProps} />;
  }
  function Subject({ reversed = false }: { reversed?: boolean }) {
    return (
      <Tabs.Root>
        <List start={reversed ? "0px" : "84px"} end={reversed ? "84px" : "0px"} />
      </Tabs.Root>
    );
  }
  const { rerender } = render(<Subject />);
  await act(async () => {
    await Promise.resolve();
  });
  expect(measure).toHaveBeenCalledTimes(1);

  await expectRenderSnapshot(
    () =>
      act(async () => {
        rerender(<Subject reversed />);
        await Promise.resolve();
      }),
    "swap insets",
  );
  expect(measure).toHaveBeenCalledTimes(2);

  await act(async () => {
    rerender(<Subject reversed />);
    await Promise.resolve();
  });
  expect(measure).toHaveBeenCalledTimes(2);
});

function fireBindEvent(element: Element, eventName: string, detail: Record<string, number>) {
  const init = { eventType: "bindEvent", eventName, detail };
  const event = createEvent(`bindEvent:${eventName}`, element, init);
  Object.assign(event, init);
  lynxTestingEnv.switchToBackgroundThread();
  act(() => {
    element.dispatchEvent(event);
  });
}

it("aligns without animation once the list is shown again", async () => {
  const listRef = React.createRef<NodesRef>();
  function Subject({ value }: { value: string }) {
    return (
      <Tabs.Root value={value}>
        <Tabs.List ref={listRef}>
          <Tabs.Trigger value="one" data-testid="one">
            one
          </Tabs.Trigger>
          <Tabs.Trigger value="two" data-testid="two">
            two
          </Tabs.Trigger>
          <Tabs.Trigger value="three" data-testid="three">
            three
          </Tabs.Trigger>
        </Tabs.List>
      </Tabs.Root>
    );
  }
  const { container, rerender } = render(<Subject value="three" />);
  const list = container.querySelector("scroll-view");
  const content = list?.firstElementChild;
  if (!list || !content || !listRef.current) throw new Error("Expected the tabs list.");

  // The testing NodesRef throws from `invoke`, so record the UI method calls on this instance instead.
  const invoke = rs.fn((_options: uiMethodOptions) => ({ exec: () => {} }));
  Reflect.set(listRef.current, "invoke", invoke);
  const scrollCalls = () => invoke.mock.calls.map(([options]) => options.params);
  function setTriggerWidth(value: string, width: number) {
    const trigger = container.querySelector(`[data-testid="${value}"]`);
    if (!trigger) throw new Error(`Expected trigger ${value}.`);

    fireBindEvent(trigger, "layoutchange", { width });
  }

  await act(async () => {
    fireBindEvent(list, "layoutchange", { width: 150 });
    fireBindEvent(content, "layoutchange", { width: 332 });
    await Promise.resolve();
  });
  for (const value of ["one", "two", "three"]) setTriggerWidth(value, 100);
  expect(scrollCalls()).toEqual([{ offset: 132, smooth: false }]);

  fireBindEvent(list, "scroll", { scrollLeft: 132, scrollWidth: 332 });
  invoke.mockClear();

  // 조상이 `display: none`이 되면 목록과 trigger가 폭 0을 보고하고 스크롤 위치가 0으로 돌아간다.
  fireBindEvent(list, "layoutchange", { width: 0 });
  setTriggerWidth("one", 0);
  setTriggerWidth("two", 0);
  setTriggerWidth("three", 0);
  fireBindEvent(list, "scroll", { scrollLeft: 0, scrollWidth: 332 });
  expect(scrollCalls()).toEqual([]);

  fireBindEvent(list, "layoutchange", { width: 150 });
  for (const value of ["one", "two", "three"]) setTriggerWidth(value, 100);
  expect(scrollCalls()).toEqual([{ offset: 132, smooth: false }]);

  fireBindEvent(list, "scroll", { scrollLeft: 132, scrollWidth: 332 });
  invoke.mockClear();

  rerender(<Subject value="two" />);
  expect(scrollCalls()).toEqual([{ offset: 32, smooth: true }]);
});

it("retries the alignment when contentsizechanged arrives without the scroll the call should have caused", async () => {
  const listRef = React.createRef<NodesRef>();
  const { container } = render(
    <Tabs.Root defaultValue="three">
      <Tabs.List ref={listRef}>
        <Tabs.Trigger value="one" data-testid="one">
          one
        </Tabs.Trigger>
        <Tabs.Trigger value="two" data-testid="two">
          two
        </Tabs.Trigger>
        <Tabs.Trigger value="three" data-testid="three">
          three
        </Tabs.Trigger>
      </Tabs.List>
    </Tabs.Root>,
  );
  const list = container.querySelector("scroll-view");
  const content = list?.firstElementChild;
  if (!list || !content || !listRef.current) throw new Error("Expected the tabs list.");

  const invoke = rs.fn((_options: uiMethodOptions) => ({ exec: () => {} }));
  Reflect.set(listRef.current, "invoke", invoke);
  const scrollCalls = () => invoke.mock.calls.map(([options]) => options.params);

  await act(async () => {
    fireBindEvent(list, "layoutchange", { width: 150 });
    fireBindEvent(content, "layoutchange", { width: 332 });
    await Promise.resolve();
  });
  for (const value of ["one", "two", "three"]) {
    const trigger = container.querySelector(`[data-testid="${value}"]`);
    if (!trigger) throw new Error(`Expected trigger ${value}.`);
    fireBindEvent(trigger, "layoutchange", { width: 100 });
  }
  expect(scrollCalls()).toEqual([{ offset: 132, smooth: false }]);

  // Android가 내용 크기를 알기 전의 호출을 무시하면 scroll 이벤트 없이 이 이벤트만 온다.
  fireBindEvent(list, "contentsizechanged", { scrollLeft: Number.NaN, scrollWidth: 332 });
  expect(scrollCalls()).toEqual([
    { offset: 132, smooth: false },
    { offset: 132, smooth: false },
  ]);

  fireBindEvent(list, "scroll", { scrollLeft: 132, scrollWidth: 332 });
  invoke.mockClear();
  fireBindEvent(list, "contentsizechanged", { scrollLeft: Number.NaN, scrollWidth: 332 });
  expect(scrollCalls()).toEqual([]);
});
