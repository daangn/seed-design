import { aggregate, makeEvent, type DomainEvent, type Stack } from "@stackflow/core";
import { fireEvent, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, mock } from "bun:test";
import { appBarAnatomy } from "../AppBar/anatomy";
import { appScreenAnatomy } from "../AppScreen/anatomy";

// `useGlobalInteraction` (and the `useTopActivity` it calls) only consume
// `useStack` from @stackflow/react. Mocking just that lets the test feed real
// Stack snapshots — built by @stackflow/core's own reducer — without pulling in
// a renderer plugin. Registered before the dynamic import below so the hook
// picks it up.
let currentStack: Stack;
mock.module("@stackflow/react", () => ({ useStack: () => currentStack }));

const { useGlobalInteraction } = await import("./useGlobalInteraction");
const { findTransitionTargets, setIdlePositions } = await import("./dom");
const { useSwipeBack } = await import("./useSwipeBack");
const { GlobalInteractionProvider } = await import("./useGlobalInteractionContext");

// happy-dom ships no WAAPI. A `finished` that never settles models an
// animation that is still in flight, which is all these tests need.
Element.prototype.animate = (() => ({
  finished: new Promise<void>(() => {}),
  cancel() {},
})) as Element["animate"];

// ─── Real stack snapshots ───────────────────────────────────────────────────

const T0 = 1_000_000;
const TRANSITION_DURATION = 350;

/** Zero-padded so the reducer's lexicographic sort by id matches insertion order. */
function evt<T extends DomainEvent["name"]>(
  seq: number,
  name: T,
  params: Omit<Extract<DomainEvent, { name: T }>, "id" | "name" | "eventDate">,
) {
  return makeEvent(name, {
    ...params,
    id: String(seq).padStart(4, "0"),
    eventDate: T0 + seq,
  });
}

const BASE_EVENTS: DomainEvent[] = [
  evt(1, "Initialized", { transitionDuration: TRANSITION_DURATION }),
  evt(2, "ActivityRegistered", { activityName: "Screen" }),
  evt(3, "Pushed", { activityId: "a1", activityName: "Screen", activityParams: {} }),
  evt(4, "Pushed", { activityId: "a2", activityName: "Screen", activityParams: {} }),
];

/** Far enough past every eventDate that both pushes have settled. */
const SETTLED_AT = T0 + TRANSITION_DURATION * 10;

const POP_SEQ = 5;

function stackAfter(...extraEvents: DomainEvent[]): Stack {
  return aggregate([...BASE_EVENTS, ...extraEvents], SETTLED_AT);
}

/** `pop({ animate: false })` — stackflow maps it to `skipExitActiveState`. */
const POP_WITHOUT_ANIMATION = evt(POP_SEQ, "Popped", { skipExitActiveState: true });

/** A plain animated `pop()`, still mid-flight at `SETTLED_AT`. */
const POP_WITH_ANIMATION = makeEvent("Popped", {
  id: String(POP_SEQ).padStart(4, "0"),
  eventDate: SETTLED_AT,
});

// ─── Harness ────────────────────────────────────────────────────────────────

function ActivityMarkup({ id, isTop }: { id: string; isTop: boolean }) {
  return (
    <section
      data-part={appScreenAnatomy.activity}
      data-activity-id={id}
      data-transition-style="slideFromRightIOS"
      {...(isTop ? { "data-activity-is-top": "" } : {})}
    >
      <div data-part={appScreenAnatomy.layer} data-testid={`${id}-layer`} />
      <div data-part={appScreenAnatomy.dim} />
      <div data-part={appBarAnatomy.root}>
        <div data-part={appBarAnatomy.background} />
        <div data-part={appBarAnatomy.main} data-testid={`${id}-title`} />
        <div data-part={appBarAnatomy.icon} data-testid={`${id}-icon`} />
      </div>
    </section>
  );
}

function Harness() {
  const { stackRef } = useGlobalInteraction();

  // Mirrors the core's `visibleActivities` filter — exit-done is unmounted.
  const visible = currentStack.activities.filter((a) => a.transitionState !== "exit-done");

  return (
    <div ref={stackRef} data-testid="stack">
      {visible.map((activity) => (
        <ActivityMarkup key={activity.id} id={activity.id} isTop={activity.isTop} />
      ))}
    </div>
  );
}

// ─── Tests ──────────────────────────────────────────────────────────────────

describe("useGlobalInteraction — settle safety-net", () => {
  beforeEach(() => {
    currentStack = stackAfter();
  });

  it("leaves the behind layer pinned at its idle offset while a2 is on top", () => {
    // Premise check: a settled push is idle, with a2 on top.
    expect(currentStack.globalTransitionState).toBe("idle");
    expect(currentStack.activities.find((a) => a.isTop)?.id).toBe("a2");

    const { getByTestId, rerender } = render(<Harness />);

    // Exactly what the push's finished handler leaves behind.
    setIdlePositions(findTransitionTargets(getByTestId("stack")), "slideFromRightIOS");
    rerender(<Harness />);

    expect(getByTestId("a1-layer").style.transform).toBe("translate3d(-30%, 0, 0)");
  });

  it("clears the landing activity when pop({ animate: false }) skips exit-active", () => {
    const { getByTestId, rerender } = render(<Harness />);
    setIdlePositions(findTransitionTargets(getByTestId("stack")), "slideFromRightIOS");

    currentStack = stackAfter(POP_WITHOUT_ANIMATION);

    // Premise: the transition state machine never moves — a1 just becomes top.
    expect(currentStack.globalTransitionState).toBe("idle");
    expect(currentStack.activities.find((a) => a.isTop)?.id).toBe("a1");

    rerender(<Harness />);

    expect(getByTestId("a1-layer").style.transform).toBe("");
    expect(getByTestId("a1-title").style.transform).toBe("");
    expect(getByTestId("a1-title").style.opacity).toBe("");
    expect(getByTestId("a1-icon").style.opacity).toBe("");
  });

  it("does not touch inline styles while a transition is still in flight", () => {
    const { getByTestId, rerender } = render(<Harness />);
    setIdlePositions(findTransitionTargets(getByTestId("stack")), "slideFromRightIOS");

    currentStack = stackAfter(POP_WITH_ANIMATION);

    // Premise: an animated pop parks a2 in exit-active, so the stack is loading.
    expect(currentStack.globalTransitionState).toBe("loading");
    expect(currentStack.activities.find((a) => a.id === "a2")?.transitionState).toBe("exit-active");

    rerender(<Harness />);

    // The WAAPI pop animation owns the unwind from here — the safety-net must
    // stay out of the way until everything settles.
    expect(getByTestId("a1-layer").style.transform).toBe("translate3d(-30%, 0, 0)");
  });
});

// ─── Swipe back gesture ─────────────────────────────────────────────────────

function isAppBarScrub(el: Element, options: unknown) {
  return (
    el instanceof HTMLElement &&
    el.dataset["part"] === appBarAnatomy.background &&
    (options as KeyframeAnimationOptions | undefined)?.fill === "forwards" &&
    (options as KeyframeAnimationOptions | undefined)?.duration === 1
  );
}

function countAppBarScrubs() {
  const calls = { count: 0 };
  const original = Element.prototype.animate;
  Element.prototype.animate = function (this: Element, keyframes, options) {
    if (isAppBarScrub(this, options)) calls.count += 1;
    return original.call(this, keyframes, options);
  } as Element["animate"];
  return { calls, restore: () => (Element.prototype.animate = original) };
}

function nextFrame() {
  return new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}

describe("useGlobalInteraction — swipe back", () => {
  beforeEach(() => {
    currentStack = stackAfter();
  });

  it("ignores a move that arrives after the gesture ended", () => {
    let api: ReturnType<typeof useGlobalInteraction> | undefined;
    function ApiHarness() {
      const value = useGlobalInteraction();
      api = value;
      const visible = currentStack.activities.filter((a) => a.transitionState !== "exit-done");
      return (
        <div ref={value.stackRef} data-testid="stack">
          {visible.map((activity) => (
            <ActivityMarkup key={activity.id} id={activity.id} isTop={activity.isTop} />
          ))}
        </div>
      );
    }
    render(<ApiHarness />);
    if (!api) throw new Error("harness did not render");

    api.startSwipeBack({ x0: 0, t0: 0 });
    api.endSwipeBack();

    const { calls, restore } = countAppBarScrubs();
    try {
      api.moveSwipeBack({ x: 100, t: 16 });
    } finally {
      restore();
    }

    expect(calls.count).toBe(0);
  });

  it("does not call onSwipeBackMove after the touch ends before the move's frame", async () => {
    const onSwipeBackMove = mock();
    const onSwipeBackEnd = mock();
    const edge = renderSwipeEdge({ onSwipeBackMove, onSwipeBackEnd });

    const { calls, restore } = countAppBarScrubs();
    try {
      fireEvent.touchStart(edge, { touches: [{ clientX: 5, clientY: 400 }] });
      fireEvent.touchMove(edge, { touches: [{ clientX: 100, clientY: 400 }] });
      fireEvent.touchEnd(edge, { touches: [] });
      await nextFrame();
    } finally {
      restore();
    }

    expect(onSwipeBackEnd).toHaveBeenCalledTimes(1);
    expect(onSwipeBackMove).not.toHaveBeenCalled();
    expect(calls.count).toBe(0);
  });

  it("ignores a second edge touch that keeps moving after the first one lifts", async () => {
    const edge = renderSwipeEdge({});
    const a = { identifier: 0, clientX: 3, clientY: 400 };
    const b = { identifier: 1, clientX: 12, clientY: 400 };

    const { calls, restore } = countAppBarScrubs();
    try {
      fireEvent.touchStart(edge, { touches: [a] });
      fireEvent.touchStart(edge, { touches: [a, b] });
      fireEvent.touchEnd(edge, { touches: [b] });
      fireEvent.touchMove(edge, { touches: [{ ...b, clientX: 45 }] });
      await nextFrame();
    } finally {
      restore();
    }

    expect(calls.count).toBe(0);
  });
});

function renderSwipeEdge(props: Parameters<typeof useSwipeBack>[0]) {
  function Edge() {
    const { edgeProps } = useSwipeBack(props);
    return <div data-testid="edge" {...edgeProps} />;
  }
  function SwipeHarness() {
    const value = useGlobalInteraction();
    const visible = currentStack.activities.filter((a) => a.transitionState !== "exit-done");
    return (
      <GlobalInteractionProvider value={value}>
        <div ref={value.stackRef}>
          {visible.map((activity) => (
            <ActivityMarkup key={activity.id} id={activity.id} isTop={activity.isTop} />
          ))}
        </div>
        <Edge />
      </GlobalInteractionProvider>
    );
  }
  return render(<SwipeHarness />).getByTestId("edge");
}
