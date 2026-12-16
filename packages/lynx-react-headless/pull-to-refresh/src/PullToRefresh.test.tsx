import "@testing-library/jest-dom";
import { createEvent, fireEvent, render, waitSchedule } from "@lynx-js/react/testing-library";
import { runWorkletCtx, type Worklet } from "@lynx-js/react/worklet-runtime/bindings";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { beforeEach, afterEach, describe, expect, it, rs } from "@rstest/core";
import {
  PullToRefresh,
  usePullToRefreshContext,
  usePullToRefreshPreventPull,
  type PullToRefreshRootProps,
} from "./index";

let frames = new Map<number, () => void>();
let invokeUiMethod: ReturnType<typeof rs.fn>;
let now = 0;
let stateRenders = 0;

beforeEach(() => {
  frames = new Map();
  now = 0;
  stateRenders = 0;
  rs.useFakeTimers({ toFake: ["Date"] });
  rs.setSystemTime(now);
  let next = 1;
  const mt = lynxTestingEnv.mainThread.globalThis as Record<string, unknown>;

  mt.requestAnimationFrame = (callback: () => void) => {
    const id = next++;
    frames.set(id, callback);
    return id;
  };

  mt.cancelAnimationFrame = (id: number) => frames.delete(id);

  invokeUiMethod = rs.fn(
    (
      _element: unknown,
      _method: string,
      _params: Record<string, unknown>,
      callback: (result: { code: number; data: null }) => void,
    ) => callback({ code: 0, data: null }),
  );

  mt.__InvokeUIMethod = invokeUiMethod;
});

afterEach(() => {
  rs.useRealTimers();
});

function get(selector: string): HTMLElement {
  const element = elementTree.root?.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(selector);
  return element;
}

function State() {
  stateRenders++;
  const { state } = usePullToRefreshContext();
  return <text className="state">{state}</text>;
}

function Protected() {
  const props = usePullToRefreshPreventPull();

  return (
    <view className="protected" {...props}>
      <text>보호 영역</text>
    </view>
  );
}

type SceneProps = PullToRefreshRootProps & {
  contentProps?: PullToRefresh.ContentProps;
  listContentProps?: PullToRefresh.ListContentProps;
};

function Scene({ contentProps, listContentProps, ...props }: SceneProps) {
  return (
    <PullToRefresh.Root className="root" {...props}>
      <PullToRefresh.Indicator className="indicator">
        {() => <text>진행률</text>}
      </PullToRefresh.Indicator>
      {listContentProps ? (
        <>
          {/* Tests do not render list-item, so the observed element sits outside the list. */}
          <State />
          <PullToRefresh.ListContent className="content" {...listContentProps}>
            <list-item item-key="item">
              <text>항목</text>
            </list-item>
          </PullToRefresh.ListContent>
        </>
      ) : (
        <PullToRefresh.Content className="content" {...contentProps}>
          <State />
          <Protected />
        </PullToRefresh.Content>
      )}
    </PullToRefresh.Root>
  );
}

async function mount(props: SceneProps = {}) {
  const result = render(<Scene {...props} />, {
    enableMainThread: true,
    enableBackgroundThread: true,
  });

  await waitSchedule();
  return result;
}

async function flush() {
  await waitSchedule();
  await waitSchedule();
}

async function frame(ms: number) {
  now += ms;
  rs.setSystemTime(now);
  const pending = [...frames];

  for (const [id, callback] of pending) {
    frames.delete(id);
    lynxTestingEnv.switchToMainThread();
    callback();
    lynxTestingEnv.switchToBackgroundThread();
  }

  await flush();
}

const consume = rs.fn();

function registerGesture() {
  const element = get(".content") as HTMLElement & {
    gesture: { config: { callbacks: { name: string; callback: Worklet }[] } };
  };

  // Pins the first registered worklet to replay native input without BG callback re-registration.
  const callbacks = new Map(
    element.gesture.config.callbacks.map(({ name, callback }) => [name, callback]),
  );

  return (name: string, y: number, x = 100, type?: string) => {
    const callback = callbacks.get(name);
    if (!callback) throw new Error(name);
    lynxTestingEnv.switchToMainThread();

    try {
      runWorkletCtx(callback, [
        { params: { clientY: y, clientX: x, type }, currentTarget: { element: null } },
        { __ConsumeGesture: consume },
      ]);
    } finally {
      lynxTestingEnv.switchToBackgroundThread();
    }
  };
}

function gesture(name: string, y: number, x = 100, type?: string) {
  registerGesture()(name, y, x, type);
}

function touch(selector: string, name: string, eventType: string) {
  const target = get(selector);
  const payload = { eventType, eventName: name };
  const event = createEvent(`${eventType}:${name}`, target, payload);
  Object.assign(event, payload);
  fireEvent(target, event);
}

function displacement() {
  return Number(/translateY\(([^p]+)px\)/.exec(get(".content").style.transform)?.[1] ?? 0);
}

function scroll(scrollTop: number, eventName = "scroll") {
  const content = get(".content");
  const payload = { eventType: "bindEvent", eventName, detail: { scrollTop } };
  const event = createEvent(`bindEvent:${eventName}`, content, payload);
  Object.assign(event, payload);
  content.dispatchEvent(event);
}

function pull(y = 250) {
  gesture("onBegin", 100);
  gesture("onUpdate", 110);
  gesture("onUpdate", y);
}

describe("PullToRefresh MT", () => {
  it("손가락 변위를 같은 MT frame에 적용하고 짧은 release를 ease로 복귀한다", async () => {
    const onPtrRefresh = rs.fn(async () => {});
    await mount({ onPtrRefresh });
    pull(150);
    expect(displacement()).toBe(30);
    expect(get(".indicator").style.transform).toBe("translateY(-58px)");
    expect(Number(get(".indicator").style.opacity)).toBeCloseTo(30 / 88);
    gesture("onEnd", 150);
    await flush();
    await frame(150);
    expect(displacement()).toBeCloseTo(30 * (1 - 0.8024), 2);
    await frame(150);
    expect(displacement()).toBe(0);
    expect(onPtrRefresh).not.toHaveBeenCalled();
    expect(get(".state")).toHaveTextContent("idle");
  });

  it("받아들인 당김은 native 스크롤을 끄지 않고 경계 이탈만 즉시 되돌린다", async () => {
    await mount();
    const native = registerGesture();
    native("onBegin", 100);
    native("onUpdate", 110);
    expect(get(".content")).toHaveAttribute("enable-scroll", "true");

    const content = get(".content");

    const payload = {
      eventType: "bindEvent",
      eventName: "scroll",
      detail: { scrollTop: 12 },
    };

    const scroll = createEvent("bindEvent:scroll", content, payload);
    Object.assign(scroll, payload);
    content.dispatchEvent(scroll);

    expect(invokeUiMethod).toHaveBeenCalledWith(
      expect.anything(),
      "scrollTo",
      { offset: 0, index: 0, smooth: false },
      expect.any(Function),
    );

    native("onUpdate", 120);
    expect(displacement()).toBeGreaterThan(0);
  });

  it("자연 높이를 측정한 Indicator는 threshold와 별개로 당김 위치를 계산한다", async () => {
    await mount();
    const indicator = get(".indicator");

    function layout(height: number) {
      const payload = { eventType: "bindEvent", eventName: "layoutchange", detail: { height } };
      const event = createEvent("bindEvent:layoutchange", indicator, payload);
      Object.assign(event, payload);
      indicator.dispatchEvent(event);
    }

    layout(88);
    pull(190);
    expect(displacement()).toBe(60);
    expect(indicator.style.transform).toBe("translateY(-28px)");
    layout(24);
    expect(displacement()).toBe(60);
    expect(indicator.style.transform).toBe("translateY(0px)");
    layout(176);
    gesture("onUpdate", 286);
    expect(displacement()).toBe(132);
    expect(indicator.style.transform).toBe("translateY(-44px)");
  });

  it("end·refresh 순서를 지키고 loading 동안 88px에 머물며 실패 settle도 복귀한다", async () => {
    let reject: (error: Error) => void = () => {};

    const promise = new Promise<void>((_, r) => {
      reject = r;
    });

    const calls: string[] = [];

    const props = {
      onPtrPullStart: () => calls.push("start"),
      onPtrPullMove: () => calls.push("move"),
      onPtrReady: () => calls.push("ready"),
      onPtrPullEnd: () => calls.push("end"),
      onPtrRefresh: () => {
        calls.push("refresh");
        return promise;
      },
    };

    const result = await mount(props);
    pull();
    gesture("onEnd", 250);
    await flush();
    await frame(300);
    expect(calls).toEqual(["start", "move", "ready", "end", "refresh"]);
    expect(displacement()).toBe(88);
    expect(get(".state")).toHaveTextContent("loading");
    result.rerender(<Scene {...props} disabled />);
    await flush();
    expect(get(".state")).toHaveTextContent("loading");
    pull(300);
    gesture("onTouchesCancel", 300);
    gesture("onEnd", 300);
    await flush();
    expect(displacement()).toBe(88);
    expect(calls).toEqual(["start", "move", "ready", "end", "refresh"]);
    reject(new Error("실패"));
    await flush();
    await frame(300);
    expect(displacement()).toBe(0);
    expect(get(".state")).toHaveTextContent("idle");
  });

  it("cancel·disabled 중단 콜백에는 리셋 context를 주고 handler를 유지한다", async () => {
    const onPtrPullEnd = rs.fn();
    const result = await mount({ onPtrPullEnd });
    pull();
    gesture("onTouchesCancel", 250);
    await flush();

    expect(onPtrPullEnd).toHaveBeenLastCalledWith({
      y0: 0,
      y: -1,
      displacement: 0,
      displacementRatio: 0,
    });

    pull();
    await flush();
    result.rerender(<Scene disabled onPtrPullEnd={onPtrPullEnd} />);
    await flush();
    expect(onPtrPullEnd).toHaveBeenCalledTimes(2);

    expect(onPtrPullEnd).toHaveBeenLastCalledWith({
      y0: 0,
      y: -1,
      displacement: 0,
      displacementRatio: 0,
    });

    gesture("onBegin", 100);
    gesture("onUpdate", 200);
    await flush();
    expect(get(".state")).toHaveTextContent("idle");
  });

  it("처음 등록된 native worklet에도 disabled 변경과 진행 중 abort를 적용한다", async () => {
    const previousEnd = rs.fn();
    const onPtrPullEnd = rs.fn();
    const result = await mount({ onPtrPullEnd: previousEnd });
    const native = registerGesture();
    native("onBegin", 100);
    native("onUpdate", 110);
    native("onUpdate", 200);
    await flush();
    expect(get(".content")).toHaveAttribute("enable-scroll", "true");
    result.rerender(<Scene disabled onPtrPullEnd={onPtrPullEnd} />);
    await flush();
    expect(get(".content")).toHaveAttribute("enable-scroll", "true");

    expect(onPtrPullEnd).toHaveBeenCalledExactlyOnceWith({
      y0: 0,
      y: -1,
      displacement: 0,
      displacementRatio: 0,
    });

    expect(previousEnd).not.toHaveBeenCalled();
    await frame(300);
    native("onBegin", 100);
    native("onUpdate", 110);
    native("onUpdate", 200);
    await flush();
    expect(displacement()).toBe(0);
    expect(get(".state")).toHaveTextContent("idle");
    expect(onPtrPullEnd).toHaveBeenCalledTimes(1);
  });

  it("처음 등록된 worklet은 최신 배율·threshold·콜백 추가와 최신 BG 클로저를 사용한다", async () => {
    const calls: string[] = [];

    const result = await mount({
      onPtrPullStart: () => calls.push("이전 start"),
      onPtrPullEnd: () => calls.push("이전 end"),
    });

    const native = registerGesture();
    let complete: () => void = () => {};

    const pending = new Promise<void>((resolve) => {
      complete = resolve;
    });

    result.rerender(
      <Scene
        threshold={40}
        displacementMultiplier={0.5}
        onPtrPullStart={() => calls.push("최신 start")}
        onPtrPullMove={() => calls.push("최신 move")}
        onPtrPullEnd={() => calls.push("최신 end")}
        onPtrReady={() => calls.push("최신 ready")}
        onPtrRefresh={() => {
          calls.push("최신 refresh");
          return pending;
        }}
      />,
    );

    await flush();
    native("onBegin", 100);
    native("onUpdate", 110);
    native("onUpdate", 180);
    await flush();
    expect(displacement()).toBe(35);
    expect(get(".state")).toHaveTextContent("pulling");
    native("onUpdate", 192);
    native("onEnd", 192);
    await flush();

    expect(calls).toEqual([
      "최신 start",
      "최신 move",
      "최신 move",
      "최신 ready",
      "최신 end",
      "최신 refresh",
    ]);

    expect(get(".state")).toHaveTextContent("loading");
    await frame(300);
    expect(displacement()).toBe(40);
    complete();
    await flush();
    await frame(300);
    expect(displacement()).toBe(0);
    expect(get(".state")).toHaveTextContent("idle");
  });

  it("같은 pulling 상태의 연속 이동은 BG render 없이 변위만 갱신한다", async () => {
    await mount();
    pull(150);
    await flush();
    expect(get(".state")).toHaveTextContent("pulling");
    const renders = stateRenders;
    gesture("onUpdate", 170);
    await flush();
    gesture("onUpdate", 180);
    await flush();
    expect(displacement()).toBe(52.5);
    expect(stateRenders).toBe(renders);
  });

  it("성공 settle은 idle로 복귀하고 다음 contact를 다시 받아들인다", async () => {
    let resolve: () => void = () => {};

    const pending = new Promise<void>((r) => {
      resolve = r;
    });

    await mount({ onPtrRefresh: () => pending });
    pull();
    gesture("onEnd", 250);
    await flush();
    await frame(300);
    expect(get(".state")).toHaveTextContent("loading");
    resolve();
    await flush();
    await frame(300);
    expect(displacement()).toBe(0);
    expect(get(".state")).toHaveTextContent("idle");
    pull(150);
    await flush();
    expect(displacement()).toBe(30);
    expect(get(".state")).toHaveTextContent("pulling");
  });

  it("slop 안에서 아래로 흔들린 뒤 가로로 꺾인 이동은 당기지 않고 native 중재를 해제한다", async () => {
    await mount();
    consume.mockClear();
    gesture("onBegin", 100, 100);
    gesture("onUpdate", 105, 100);
    expect(consume).not.toHaveBeenCalled();
    gesture("onUpdate", 108, 70);

    expect(consume).toHaveBeenLastCalledWith(null, expect.any(Number), {
      consume: false,
      inner: false,
    });

    gesture("onUpdate", 200, 70);
    expect(displacement()).toBe(0);
  });

  it("같은 터치에서 native gesture가 다시 begin해도 당김을 다시 시작하지 않는다", async () => {
    const onPtrPullStart = rs.fn();
    const onPtrPullEnd = rs.fn();
    await mount({ onPtrPullStart, onPtrPullEnd });
    touch(".root", "touchstart", "capture-bind");
    gesture("onBegin", 100, 100, "touchstart");
    gesture("onUpdate", 120);
    gesture("onEnd", 120);
    // A NativeGesture that ends mid-touch begins again on touchmove.
    gesture("onBegin", 125, 100, "touchmove");
    gesture("onUpdate", 125);
    gesture("onUpdate", 160);
    gesture("onEnd", 160);
    await flush();
    expect(onPtrPullStart).toHaveBeenCalledTimes(1);
    expect(onPtrPullEnd).toHaveBeenCalledTimes(1);

    // A new touch is treated as a new contact regardless of the begin kind.
    touch(".root", "touchstart", "capture-bind");
    gesture("onBegin", 200, 100, "touchmove");
    gesture("onUpdate", 230);
    await flush();
    expect(onPtrPullStart).toHaveBeenCalledTimes(2);
  });

  it("touchstart 이벤트가 gesture begin보다 늦게 와도 같은 터치의 다시 begin으로 당김을 반복하지 않는다", async () => {
    const onPtrPullStart = rs.fn();
    const onPtrPullEnd = rs.fn();
    await mount({ onPtrPullStart, onPtrPullEnd });
    // With iOS `enableMultiTouch`, touchstart reaches the gesture arena first and the touch event
    // arrives later.
    gesture("onBegin", 100, 100, "touchstart");
    touch(".root", "touchstart", "capture-bind");
    gesture("onUpdate", 120);
    gesture("onEnd", 120);
    gesture("onBegin", 125, 100, "touchmove");
    gesture("onUpdate", 125);
    gesture("onUpdate", 160);
    gesture("onEnd", 160);
    await flush();
    expect(onPtrPullStart).toHaveBeenCalledTimes(1);
    expect(onPtrPullEnd).toHaveBeenCalledTimes(1);
  });

  it("slop 안에서 끝난 native gesture가 다시 begin하면 터치 시작점에서 판정을 이어간다", async () => {
    const onPtrPullStart = rs.fn();
    await mount({ onPtrPullStart });
    touch(".root", "touchstart", "capture-bind");
    gesture("onBegin", 100, 100, "touchstart");
    gesture("onUpdate", 105);
    gesture("onEnd", 105);
    gesture("onBegin", 108, 100, "touchmove");
    gesture("onUpdate", 108);
    expect(onPtrPullStart).not.toHaveBeenCalled();
    gesture("onUpdate", 130);
    await flush();
    expect(onPtrPullStart).toHaveBeenCalledTimes(1);
  });

  it("위 이동·가로 이동·스크롤 중·보호 contact는 native 중재를 해제한다", async () => {
    await mount();

    for (const [y, x] of [
      [90, 100],
      [110, 200],
    ]) {
      consume.mockClear();
      gesture("onBegin", 100);
      gesture("onUpdate", y, x);

      expect(consume).toHaveBeenLastCalledWith(null, expect.any(Number), {
        consume: false,
        inner: false,
      });
    }

    const content = get(".content");

    const scrollPayload = {
      eventType: "bindEvent",
      eventName: "scroll",
      detail: { scrollTop: 20 },
    };

    const scroll = createEvent("bindEvent:scroll", content, scrollPayload);
    Object.assign(scroll, scrollPayload);
    content.dispatchEvent(scroll);
    consume.mockClear();
    pull();

    expect(consume).toHaveBeenLastCalledWith(null, expect.any(Number), {
      consume: false,
      inner: false,
    });

    scrollPayload.detail.scrollTop = 0;
    const top = createEvent("bindEvent:scroll", content, scrollPayload);
    Object.assign(top, scrollPayload);
    content.dispatchEvent(top);
    touch(".root", "touchstart", "bindEvent");
    touch(".protected", "touchstart", "bindEvent");
    consume.mockClear();
    pull();

    expect(consume).toHaveBeenLastCalledWith(null, expect.any(Number), {
      consume: false,
      inner: false,
    });

    expect(displacement()).toBe(0);
  });
});

describe("PullToRefresh ListContent", () => {
  it("list-container·세로·bounces 없음과 초기 transform을 기본으로 둔다", async () => {
    await mount({ listContentProps: {} });
    const content = get(".content");
    expect(content.tagName.toLowerCase()).toBe("list");
    expect(content).toHaveAttribute("custom-list-name", "list-container");
    expect(content).toHaveAttribute("scroll-orientation", "vertical");
    expect(content).toHaveAttribute("bounces", "false");
    expect(content.style.transform).toBe("translateY(0px)");
  });

  it("list 구현과 bounces 기본값은 사용자 props로 덮는다", async () => {
    await mount({ listContentProps: { "custom-list-name": "list", bounces: true } });
    expect(get(".content")).toHaveAttribute("custom-list-name", "list");
    expect(get(".content")).toHaveAttribute("bounces", "true");
  });

  it("받아들인 당김의 경계 이탈은 scrollToPosition으로 되돌리고 사용자 scroll handler도 호출한다", async () => {
    await mount({
      listContentProps: {
        "main-thread:bindscroll": (event) => {
          "main thread";
          (globalThis as { userScrollTop?: number }).userScrollTop = event.detail.scrollTop;
        },
      },
    });

    const native = registerGesture();
    native("onBegin", 100);
    native("onUpdate", 110);
    scroll(12);

    expect(invokeUiMethod).toHaveBeenCalledWith(
      expect.anything(),
      "scrollToPosition",
      { position: 0, alignTo: "top", offset: 0, smooth: false },
      expect.any(Function),
    );

    expect(invokeUiMethod).not.toHaveBeenCalledWith(
      expect.anything(),
      "scrollTo",
      expect.anything(),
      expect.any(Function),
    );

    expect((globalThis as { userScrollTop?: number }).userScrollTop).toBe(12);
    native("onUpdate", 120);
    expect(displacement()).toBeGreaterThan(0);
  });

  it("상태가 바뀌어 다시 렌더해도 당김 변위를 유지하고 loading 뒤 복귀한다", async () => {
    let resolve: () => void = () => {};

    const pending = new Promise<void>((r) => {
      resolve = r;
    });

    await mount({ listContentProps: {}, onPtrRefresh: () => pending });
    pull(150);
    await flush();
    expect(get(".state")).toHaveTextContent("pulling");
    expect(displacement()).toBe(30);
    gesture("onUpdate", 250);
    gesture("onEnd", 250);
    await flush();
    await frame(300);
    expect(get(".state")).toHaveTextContent("loading");
    expect(displacement()).toBe(88);
    resolve();
    await flush();
    await frame(300);
    expect(displacement()).toBe(0);
    expect(get(".state")).toHaveTextContent("idle");
  });

  it("스크롤된 list에서 시작한 당김은 native 중재를 해제한다", async () => {
    await mount({ listContentProps: {} });
    scroll(20);
    consume.mockClear();
    pull();

    expect(consume).toHaveBeenLastCalledWith(null, expect.any(Number), {
      consume: false,
      inner: false,
    });

    expect(displacement()).toBe(0);
  });

  it("throttle로 scroll 이벤트가 맨 위 값을 빠뜨려도 scrolltoupper로 당김을 받아들인다", async () => {
    await mount({ listContentProps: {} });
    scroll(307);
    scroll(0, "scrolltoupper");
    pull(150);
    expect(displacement()).toBe(30);
  });
});

// Snapshots render and commit counts. Renders on two threads like a device, and mount is measured
// through hydration.
describe("PullToRefresh render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  async function mountScene(props: SceneProps = {}) {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = render(<Scene {...props} />, threads);
    }, "mount");

    return view;
  }

  function fireIndicatorLayout(height: number) {
    const indicator = get(".indicator");
    const payload = { eventType: "bindEvent", eventName: "layoutchange", detail: { height } };
    const event = createEvent("bindEvent:layoutchange", indicator, payload);
    Object.assign(event, payload);
    indicator.dispatchEvent(event);
  }

  it("uncontrolled pull, move, release, and indicator layout", async () => {
    const view = await mountScene();
    await expectRenderSnapshot(() => view.rerender(<Scene />), "rerender");
    await expectRenderSnapshot(() => fireIndicatorLayout(88), "indicator layout");
    await expectRenderSnapshot(() => fireIndicatorLayout(88), "same indicator layout");
    await expectRenderSnapshot(() => pull(150), "pull start");
    expect(get(".state")).toHaveTextContent("pulling");
    expect(displacement()).toBe(30);
    await expectRenderSnapshot(() => gesture("onUpdate", 170), "pull move");
    expect(displacement()).toBe(45);

    await expectRenderSnapshot(async () => {
      gesture("onEnd", 170);
      await flush();
      await frame(300);
    }, "release without refresh");

    expect(get(".state")).toHaveTextContent("idle");
    expect(displacement()).toBe(0);
  });

  it("pull to ready, refresh, and settle", async () => {
    let resolve: () => void = () => {};

    const pending = new Promise<void>((r) => {
      resolve = r;
    });

    const onPtrRefresh = () => pending;
    await mountScene({ onPtrRefresh });
    await expectRenderSnapshot(() => pull(250), "pull to ready");
    expect(get(".state")).toHaveTextContent("ready");

    await expectRenderSnapshot(async () => {
      gesture("onEnd", 250);
      await flush();
      await frame(300);
    }, "release to loading");

    expect(get(".state")).toHaveTextContent("loading");
    expect(displacement()).toBe(88);

    await expectRenderSnapshot(async () => {
      resolve();
      await flush();
      await frame(300);
    }, "settle refresh");

    expect(get(".state")).toHaveTextContent("idle");
    expect(displacement()).toBe(0);
  });

  it("disabled", async () => {
    const view = await mountScene({ disabled: true });
    await expectRenderSnapshot(() => pull(250), "pull disabled");
    expect(get(".state")).toHaveTextContent("idle");
    expect(displacement()).toBe(0);
    await expectRenderSnapshot(() => view.rerender(<Scene />), "enable");
  });

  it("ListContent", async () => {
    const listContentProps = {};
    const view = await mountScene({ listContentProps });

    await expectRenderSnapshot(
      () => view.rerender(<Scene listContentProps={listContentProps} />),
      "rerender",
    );

    await expectRenderSnapshot(() => pull(150), "pull start");
    expect(get(".state")).toHaveTextContent("pulling");
    expect(displacement()).toBe(30);
  });
});
