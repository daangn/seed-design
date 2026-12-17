import * as actualReactLynx from "@lynx-js/react" with { rstest: "importActual" };
import { createRef, runOnMainThread, useEffect, type MainThreadRef } from "@lynx-js/react";
import { createEvent, fireEvent, render, waitSchedule } from "@lynx-js/react/testing-library";
import { useMotionValueRef, type MotionValue } from "@lynx-js/motion/mini";
import { PresenceState } from "@lynx-js/lynx-ui-presence";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { afterEach, beforeEach, describe, expect, it, rs } from "@rstest/core";
import { useSnap, type SnapOptions } from "./useSnap";
import { SheetRoot } from "../SheetRoot";
import { SheetContent } from "../SheetContent";
import { SheetHandle } from "../SheetHandle";
import { SheetView } from "../SheetView";
import type {
  SheetReleaseDecision,
  SheetReleaseInfo,
  SheetRootRef,
  SheetSnapPoint,
} from "../types";
import { resetDeprecatedSheetPropWarnings } from "../utils";
import { BottomSheetContent, BottomSheetRoot } from "../../BottomSheet";
import {
  useBottomSheetNoDrag,
  useBottomSheetScrollHandoff,
  type UseBottomSheetScrollHandoffOptions,
} from "../../useBottomSheetScrollHandoff";

type TestMotion = {
  finish: (target: number) => void;
  settle: () => void;
  create: (value: number) => MotionValue<number>;
  animate: (value: MotionValue<number>, target: number) => { then: (callback: () => void) => void };
};
type TestGlobals = typeof globalThis & { __sheetTestMotion: TestMotion };

rs.mock("@lynx-js/motion/mini", () => {
  const React = actualReactLynx;
  function animate(value: MotionValue<number>, target: number) {
    "main thread";
    return (globalThis as TestGlobals).__sheetTestMotion.animate(value, target);
  }
  return {
    animate,
    useMotionValueRef(value: number) {
      const ref = React.useMainThreadRef<MotionValue<number>>();
      React.useEffect(() => {
        React.runOnMainThread(() => {
          "main thread";
          ref.current = (globalThis as TestGlobals).__sheetTestMotion.create(value);
        })();
      }, []);
      return ref;
    },
    useMotionValueRefEvent(
      ref: MainThreadRef<MotionValue<number>>,
      event: "change",
      callback: (value: number) => void,
    ) {
      React.useEffect(() => {
        React.runOnMainThread(() => {
          "main thread";
          ref.current.on(event, callback);
        })();
      }, []);
    },
  };
});

type Snap = ReturnType<typeof useSnap>;

// mini animate.stop()은 완료 callback도 동기 호출한다. 취소 중 presence 전이까지 재현한다.
const pending = new Map<MotionValue<number>, () => void>();
const pendingTargets = new Map<MotionValue<number>, number>();
const targets: number[] = [];
const motion: TestMotion = {
  finish(target) {
    for (const [value, complete] of pending) {
      pending.delete(value);
      value.set(target);
      complete();
    }
  },
  settle() {
    for (const [value, complete] of pending) {
      pending.delete(value);
      value.set(pendingTargets.get(value) ?? value.get());
      complete();
    }
  },
  create(initial) {
    let value = initial;
    let velocity = 0;
    const listeners = new Set<(value: number) => void>();
    const instance: MotionValue<number> = {
      get: () => value,
      getVelocity: () => velocity,
      updateVelocity(next) {
        velocity = next;
      },
      isAnimating: () => pending.has(instance),
      clearListeners: () => listeners.clear(),
      destroy() {
        instance.stop();
        listeners.clear();
      },
      onChange(listener) {
        return instance.on("change", listener);
      },
      set(next: number) {
        value = next;
        for (const listener of listeners) listener(value);
      },
      jump(next: number) {
        instance.stop();
        instance.set(next);
      },
      stop() {
        const complete = pending.get(instance);
        pending.delete(instance);
        complete?.();
      },
      on(_event: string, listener: (value: number) => void) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
    return instance;
  },
  animate(value, target) {
    targets.push(target);
    pendingTargets.set(value, target);
    value.stop();
    return {
      // oxlint-disable-next-line unicorn/no-thenable -- mini animate의 thenable 계약을 재현한다.
      then: (callback) => {
        pending.set(value, callback);
      },
    };
  },
};

// The drag session reads `Date.now()` on the main thread, which shares the test's system time.
let now = 0;
function advance(ms: number) {
  now += ms;
  rs.setSystemTime(now);
}

beforeEach(() => {
  pending.clear();
  pendingTargets.clear();
  targets.length = 0;
  now = 1_000_000;
  rs.setSystemTime(now);
  Object.assign(lynxTestingEnv.mainThread.globalThis, { __sheetTestMotion: motion });
});
afterEach(() => {
  pending.clear();
  pendingTargets.clear();
  rs.useRealTimers();
  delete (lynxTestingEnv.mainThread.globalThis as Partial<TestGlobals>).__sheetTestMotion;
});

// A vertical sheet does not drag for this long (ms) after it starts opening or snaps to its highest point.
const OPEN_LOCK = 500;

async function setup(options: Partial<SnapOptions> = {}) {
  let api: Snap | undefined;
  let progressRef: MainThreadRef<MotionValue<number>> | undefined;
  function Harness() {
    const progress = useMotionValueRef(0);
    const snap = useSnap({
      snapPoints: ["fit"],
      screenHeight: 800,
      sheetProgress: progress,
      ...options,
    });
    useEffect(() => {
      api = snap;
      progressRef = progress;
    }, []);
    return <view main-thread:ref={snap.setSheetMTRef} />;
  }
  render(<Harness />, { enableMainThread: true, enableBackgroundThread: true });
  await waitSchedule();
  if (!api || !progressRef) throw new Error("Expected the sheet hook to mount");
  const snap = api;
  const progress = progressRef;
  const yRef = snap.yRef;
  const presence = snap.presenceStateMTRef;
  async function state() {
    return (await runOnMainThread(() => {
      "main thread";
      return {
        position: yRef.current.get(),
        progress: progress.current.get(),
        presence: presence.current,
      };
    })()) as { position: number; progress: number; presence: PresenceState };
  }
  async function frame(position: number) {
    await runOnMainThread((value: number) => {
      "main thread";
      yRef.current.set(value);
    })(position);
  }
  return {
    snap,
    state,
    frame,
    layout: (height: number) =>
      runOnMainThread(snap.handleSheetLayoutChangeMT)({ detail: { height } }),
    show: (animate = true) => runOnMainThread(snap.showMT)({ animate }),
    close: (animate = true) => runOnMainThread(snap.closeMT)({ animate }),
    drag: () => runOnMainThread(snap.onDragStartMT)(),
    snapTo: (index: number, animate = true) => runOnMainThread(snap.snapToMT)(index, { animate }),
    finish: (target: number) =>
      runOnMainThread((value: number) => {
        "main thread";
        (globalThis as TestGlobals).__sheetTestMotion.finish(value);
      })(target),
  };
}

describe("sheet progress across layout changes", () => {
  it("keeps an animate:false initial fit request when layout resolves", async () => {
    const sheet = await setup();
    await sheet.show(false);
    await sheet.layout(300);
    expect(await sheet.state()).toEqual({
      position: 300,
      progress: 1,
      presence: PresenceState.Entered,
    });
  });

  it("keeps entering progress moving forward when the fit height grows", async () => {
    const sheet = await setup();
    await sheet.layout(300);
    await sheet.show();
    await sheet.frame(150);
    expect((await sheet.state()).progress).toBeCloseTo(0.5);
    await sheet.layout(500);
    // The entry retargets to the new height from where it is, without a jump.
    expect(await sheet.state()).toMatchObject({ position: 150, progress: 0.5 });
    expect(targets.at(-1)).toBe(500);
    await sheet.frame(180);
    expect((await sheet.state()).progress).toBeCloseTo(0.5 + (30 / 350) * 0.5);
  });

  it("preserves partial-snap opacity when only the maximum height changes", async () => {
    const sheet = await setup({ snapPoints: [300, "fit"] });
    await sheet.layout(600);
    await sheet.show(false);
    expect((await sheet.state()).progress).toBeCloseTo(0.5);
    await sheet.layout(900);
    expect(await sheet.state()).toMatchObject({ position: 300, progress: 0.5 });
    await sheet.close();
    await sheet.frame(270);
    expect((await sheet.state()).progress).toBeCloseTo(0.45);
  });

  it("starts fading immediately when close interrupts a growing fitted sheet", async () => {
    const sheet = await setup();
    await sheet.layout(300);
    await sheet.show(false);
    await sheet.layout(500);
    await sheet.snapTo(0);
    await sheet.frame(400);
    expect((await sheet.state()).progress).toBe(1);
    await sheet.close();
    expect((await sheet.state()).presence).toBe(PresenceState.Leaving);
    await sheet.frame(360);
    expect((await sheet.state()).progress).toBeCloseTo(0.9);
    await sheet.layout(700);
    await sheet.frame(320);
    expect((await sheet.state()).progress).toBeCloseTo(0.8);
  });

  it("anchors drag opacity to the interruption point and ignores later layout changes", async () => {
    const sheet = await setup();
    await sheet.layout(300);
    await sheet.show(false);
    await sheet.layout(500);
    await sheet.snapTo(0);
    await sheet.frame(400);
    await sheet.drag();
    expect((await sheet.state()).progress).toBe(1);
    await sheet.frame(360);
    expect((await sheet.state()).progress).toBeCloseTo(0.9);
    await sheet.layout(600);
    await sheet.frame(320);
    expect((await sheet.state()).progress).toBeCloseTo(0.8);
  });

  it("drops an unresolved fit request on close and creates a fresh mapping on reopen", async () => {
    const sheet = await setup();
    await sheet.show(false);
    await sheet.close(false);
    await sheet.layout(300);
    expect(await sheet.state()).toEqual({ position: 0, progress: 0, presence: PresenceState.Left });
    await sheet.show(false);
    expect(await sheet.state()).toEqual({
      position: 300,
      progress: 1,
      presence: PresenceState.Entered,
    });
  });

  it("does not complete a canceled enter or close when a drag resurrects the sheet", async () => {
    const onEntered = rs.fn();
    const onDismiss = rs.fn();
    const onResurrected = rs.fn();
    const sheet = await setup({ onEntered, onDismiss, onResurrected });
    await sheet.layout(300);
    await sheet.show();
    await sheet.frame(150);
    await sheet.close();
    await sheet.frame(120);
    expect((await sheet.state()).progress).toBeCloseTo(0.4);
    await sheet.drag();
    await waitSchedule();
    expect((await sheet.state()).presence).toBe(PresenceState.Entering);
    expect(onEntered).not.toHaveBeenCalled();
    expect(onDismiss).not.toHaveBeenCalled();
    expect(onResurrected).toHaveBeenCalledOnce();
    await sheet.frame(90);
    expect((await sheet.state()).progress).toBeCloseTo(0.3);
  });

  it("preserves opacity through shrink and uses the new geometry for a later explicit snap", async () => {
    const sheet = await setup({ snapPoints: [150, "fit"], initialSnap: 1 });
    await sheet.layout(500);
    await sheet.show(false);
    await sheet.layout(300);
    expect(await sheet.state()).toMatchObject({ position: 500, progress: 1 });
    await sheet.snapTo(1);
    await sheet.frame(400);
    expect((await sheet.state()).progress).toBe(1);
    await sheet.snapTo(0, false);
    expect(await sheet.state()).toMatchObject({ position: 150, progress: 0.5 });
  });

  it("updates a zero-distance explicit snap to the current geometry policy", async () => {
    const sheet = await setup({ snapPoints: [300, "fit"] });
    await sheet.layout(600);
    await sheet.show(false);
    await sheet.layout(900);
    expect((await sheet.state()).progress).toBeCloseTo(0.5);
    await sheet.snapTo(0);
    expect((await sheet.state()).position).toBe(300);
    expect((await sheet.state()).progress).toBeCloseTo(1 / 3);
  });

  it("clamps spring overshoot opacity to zero and one", async () => {
    const sheet = await setup();
    await sheet.layout(300);
    await sheet.show();
    await sheet.frame(330);
    expect((await sheet.state()).progress).toBe(1);
    await sheet.frame(-30);
    expect((await sheet.state()).progress).toBe(0);
    await sheet.frame(150);
    await sheet.close();
    await sheet.frame(-30);
    expect((await sheet.state()).progress).toBe(0);
  });

  it("preserves position divided by maximum height through ordinary snaps and drags", async () => {
    const sheet = await setup({ snapPoints: [300, 600] });
    await sheet.layout(600);
    await sheet.show(false);
    expect((await sheet.state()).progress).toBeCloseTo(0.5);
    await sheet.snapTo(1);
    await sheet.frame(450);
    expect((await sheet.state()).progress).toBeCloseTo(0.75);
    await sheet.drag();
    await sheet.frame(420);
    expect((await sheet.state()).progress).toBeCloseTo(0.7);
    await sheet.close();
    await sheet.frame(300);
    expect((await sheet.state()).progress).toBeCloseTo(0.5);
  });

  it("fades between the snap point below fadeFromIndex and the fadeFromIndex snap point", async () => {
    const sheet = await setup({ snapPoints: [200, 400, 600], fadeFromIndex: 1 });
    await sheet.layout(600);
    await sheet.show(false);
    expect((await sheet.state()).progress).toBe(0);
    await sheet.snapTo(2);
    await sheet.frame(300);
    expect((await sheet.state()).progress).toBeCloseTo(0.5);
    await sheet.frame(500);
    expect((await sheet.state()).progress).toBe(1);
    await sheet.finish(600);
    await sheet.drag();
    await sheet.frame(450);
    expect((await sheet.state()).progress).toBe(1);
    await sheet.frame(350);
    expect((await sheet.state()).progress).toBeCloseTo(0.75);
    await sheet.close();
    await sheet.frame(250);
    expect((await sheet.state()).progress).toBeCloseTo(0.25);
    await sheet.frame(100);
    expect((await sheet.state()).progress).toBe(0);
  });

  it("takes the lower fade bound by position when snap points are not sorted", async () => {
    const sheet = await setup({ snapPoints: [400, 200, 600], fadeFromIndex: 0, initialSnap: 2 });
    await sheet.layout(600);
    await sheet.show(false);
    expect((await sheet.state()).progress).toBe(1);
    await sheet.snapTo(1);
    await sheet.frame(300);
    expect((await sheet.state()).progress).toBeCloseTo(0.5);
  });

  it("fades from the closed position when fadeFromIndex is the lowest snap point", async () => {
    const sheet = await setup({ snapPoints: [200, 400], fadeFromIndex: 0, initialSnap: 1 });
    await sheet.layout(400);
    await sheet.show(false);
    expect((await sheet.state()).progress).toBe(1);
    await sheet.close();
    await sheet.frame(300);
    expect((await sheet.state()).progress).toBe(1);
    await sheet.frame(100);
    expect((await sheet.state()).progress).toBeCloseTo(0.5);
  });

  it("moves the fade bounds with a fit snap point while the sheet rests at another point", async () => {
    const sheet = await setup({
      snapPoints: [200, { fit: true, min: 100, max: 600 }],
      fadeFromIndex: 1,
    });
    await sheet.layout(400);
    await sheet.show(false);
    expect((await sheet.state()).progress).toBe(0);

    // The fit point drops below the resting point, so the resting point is now past the fade.
    await sheet.layout(100);
    expect(targets).toEqual([]);
    expect(await sheet.state()).toMatchObject({ position: 200, progress: 1 });
  });
});

describe("fit size changes after the first layout", () => {
  it("enters at the laid-out height when the first layout only has the padding", async () => {
    const sheet = await setup();
    await sheet.show();
    // The first layoutchange can arrive before the children are laid out.
    await sheet.layout(80);
    expect(targets).toEqual([80]);
    await sheet.frame(60);

    await sheet.layout(169);
    expect(targets).toEqual([80, 169]);
    // The superseded entry's completion must not finish the presence.
    expect((await sheet.state()).presence).toBe(PresenceState.Entering);

    await sheet.finish(169);
    expect(await sheet.state()).toEqual({
      position: 169,
      progress: 1,
      presence: PresenceState.Entered,
    });
  });

  it("follows an open sheet whose content grows", async () => {
    const sheet = await setup();
    await sheet.show(false);
    await sheet.layout(200);
    expect((await sheet.state()).presence).toBe(PresenceState.Entered);

    await sheet.layout(320);
    expect(targets.at(-1)).toBe(320);
    await sheet.finish(320);
    expect((await sheet.state()).position).toBe(320);
  });

  it("does not snap again while the sheet is dragged", async () => {
    const sheet = await setup();
    await sheet.show(false);
    await sheet.layout(200);
    await sheet.drag();
    await sheet.frame(150);

    await sheet.layout(320);
    expect(targets).toEqual([]);
    expect((await sheet.state()).position).toBe(150);
  });

  it("leaves an explicit snap point in place when the fit size changes", async () => {
    const sheet = await setup({ snapPoints: [100, "fit"] });
    await sheet.layout(300);
    await sheet.show(false);
    await sheet.layout(400);
    expect(targets).toEqual([]);
    expect((await sheet.state()).position).toBe(100);
  });
});

describe("ranged fit snap points", () => {
  it("clamps the measured content size to the range and follows content size changes", async () => {
    const sheet = await setup({ snapPoints: [{ fit: true, min: 320, max: 500 }] });
    await sheet.show(false);
    await sheet.layout(200);
    expect((await sheet.state()).position).toBe(320);

    await sheet.layout(400);
    expect(targets.at(-1)).toBe(400);
    await sheet.finish(400);

    await sheet.layout(700);
    expect(targets.at(-1)).toBe(500);
  });

  it("resolves the fit snap points again when the viewport changes", async () => {
    let api: Snap | undefined;
    function Harness({ screenHeight }: { screenHeight: number }) {
      const snap = useSnap({
        snapPoints: [{ fit: true, min: 100, max: "50%" }, "75%"],
        screenHeight,
      });
      useEffect(() => {
        api = snap;
      });
      return <view main-thread:ref={snap.setSheetMTRef} />;
    }
    const offsets = () => runOnMainThread(api!.getResolvedSnapOffsets)();
    const { rerender } = render(<Harness screenHeight={800} />, {
      enableMainThread: true,
      enableBackgroundThread: true,
    });
    await waitSchedule();
    await runOnMainThread(api!.handleSheetLayoutChangeMT)({ detail: { height: 500 } });
    expect(await offsets()).toEqual([400, 600]);

    // The content stays at the old max, so no layoutchange follows the new viewport.
    rerender(<Harness screenHeight={600} />);
    await waitSchedule();
    expect(await offsets()).toEqual([300, 450]);
  });

  it("keeps the current snap point when expand meets another snap point at the same size", async () => {
    const active: number[] = [];
    const sheet = await setup({
      snapPoints: [
        { fit: true, min: 320, max: "50%" },
        { fit: true, min: 320, max: 600 },
      ],
      onActiveSnapChange: (index) => active.push(index),
    });
    await sheet.layout(300);
    await sheet.show(false);
    await sheet.snapTo(1, false);
    expect((await sheet.state()).position).toBe(320);
    await runOnMainThread(sheet.snap.expandMT)();
    await waitSchedule();
    expect(active).toEqual([0, 1]);

    // 내용이 커지면 현재 index의 범위로 다시 snap하고, 두 지점이 갈라진다.
    await sheet.layout(500);
    expect(targets.at(-1)).toBe(500);
    await sheet.finish(500);
    await runOnMainThread(sheet.snap.collapseMT)();
    await waitSchedule();
    expect(targets.at(-1)).toBe(400);
    expect(active).toEqual([0, 1, 0]);
  });
});

describe("sheet touch cancellation", () => {
  it.each([
    { side: "bottom" as const, handleOnly: false },
    { side: "right" as const, handleOnly: false },
    { side: "bottom" as const, handleOnly: true },
  ])(
    "finishes an interrupted entry after touchcancel: $side, handleOnly=$handleOnly",
    async ({ side, handleOnly }) => {
      const onOpen = rs.fn();
      const onClose = rs.fn();
      const { container } = render(
        <SheetRoot
          defaultShow
          snapPoints={[300]}
          side={side}
          handleOnly={handleOnly}
          screenHeight={800}
          screenWidth={400}
          onOpen={onOpen}
          onClose={onClose}
        >
          <SheetContent className="sheet-outer" innerClassName="sheet-content">
            <SheetHandle className="sheet-handle" />
          </SheetContent>
        </SheetRoot>,
        { enableMainThread: true, enableBackgroundThread: true },
      );
      await waitSchedule();
      expect(pending.size).toBe(1);
      const position = [...pending.keys()][0];
      position.set(260);
      const target = container.querySelector(
        handleOnly ? ".sheet-handle" : side === "right" ? ".sheet-content" : ".sheet-outer",
      );
      if (!target) throw new Error("Expected the drag target to mount");
      advance(OPEN_LOCK);
      fireEvent.touchstart(target, { detail: { x: 0, y: 0 } });
      fireEvent.touchmove(target, {
        detail: { x: side === "right" ? -20 : 0, y: side === "bottom" ? -20 : 0 },
      });
      await waitSchedule();
      // A sheet with one snap point resists opening by 8·(ln(d + 1) − 2) px.
      expect(position.get()).toBeCloseTo(260 + 8 * (Math.log(21) - 2));
      expect(pending.size).toBe(0);
      expect(onOpen).not.toHaveBeenCalled();

      fireEvent.touchcancel(target, { detail: { x: 0, y: 0 } });
      await waitSchedule();
      expect(pending.size).toBe(1);
      await runOnMainThread(() => {
        "main thread";
        (globalThis as TestGlobals).__sheetTestMotion.finish(300);
      })();
      await waitSchedule();
      expect(onOpen).toHaveBeenCalledOnce();
      expect(onClose).not.toHaveBeenCalled();
    },
  );
});

describe("sheet drag end", () => {
  // snapPoints [300], screenHeight 800 -> default closeThreshold 0.25 closes past min(300, 800) * 0.25 = 75.
  function finish(target: number) {
    return runOnMainThread((value: number) => {
      "main thread";
      (globalThis as TestGlobals).__sheetTestMotion.finish(value);
    })(target);
  }

  async function renderEnteredSheet(
    props: { enableDragToClose?: boolean; closeThreshold?: number } = {},
  ) {
    const onClose = rs.fn();
    const { container } = render(
      <SheetRoot defaultShow snapPoints={[300]} screenHeight={800} onClose={onClose} {...props}>
        <SheetContent className="sheet-outer" />
      </SheetRoot>,
      { enableMainThread: true, enableBackgroundThread: true },
    );
    await waitSchedule();
    const position = [...pending.keys()][0];
    if (!position) throw new Error("Expected the sheet to start entering");
    await finish(300);
    await waitSchedule();
    const target = container.querySelector(".sheet-outer");
    if (!target) throw new Error("Expected the drag target to mount");
    targets.length = 0;
    return {
      position,
      onClose,
      /** Drags `wait` ms after the previous step and releases `duration` ms after touchstart. */
      drag(points: { x?: number; y: number }[], { wait = OPEN_LOCK, duration = 1000 } = {}) {
        advance(wait);
        fireEvent.touchstart(target, { detail: { x: 0, y: 0 } });
        for (const { x = 0, y } of points) fireEvent.touchmove(target, { detail: { x, y } });
        advance(duration);
        fireEvent.touchend(target, { detail: { x: 0, y: 0 } });
      },
    };
  }

  it("closes when released past the dismiss threshold", async () => {
    const sheet = await renderEnteredSheet();
    await expectRenderSnapshot(() => sheet.drag([{ y: 130 }]), "drag past dismiss threshold");
    expect(sheet.position.get()).toBe(170);
    expect(targets).toEqual([0]);
    await finish(0);
    await waitSchedule();
    expect(sheet.onClose).toHaveBeenCalledOnce();
  });

  it("snaps back when released before the dismiss threshold", async () => {
    const sheet = await renderEnteredSheet();
    sheet.drag([{ y: 74 }]);
    await waitSchedule();
    expect(targets).toEqual([300]);
    await finish(300);

    // Snapping back to the only snap point does not start the open lock.
    sheet.drag([{ y: 75 }], { wait: 0 });
    await waitSchedule();
    expect(targets).toEqual([300, 0]);
  });

  it("closes once a slow drag reaches a quarter of the snap point", async () => {
    const sheet = await renderEnteredSheet();
    sheet.drag([{ y: 75 }]);
    await waitSchedule();
    expect(targets).toEqual([0]);
  });

  it("measures the close distance with closeThreshold", async () => {
    const sheet = await renderEnteredSheet({ closeThreshold: 0.5 });
    sheet.drag([{ y: 130 }]);
    await waitSchedule();
    expect(targets).toEqual([300]);
  });

  it("closes on a fast downward fling that has not reached the threshold", async () => {
    const sheet = await renderEnteredSheet();
    // 50px in 100ms = 500px/s, faster than the 400px/s close velocity threshold.
    sheet.drag([{ y: 50 }], { duration: 100 });
    await waitSchedule();
    expect(targets).toEqual([0]);
  });

  it("does not drag a sheet with one snap point when enableDragToClose is false", async () => {
    const sheet = await renderEnteredSheet({ enableDragToClose: false });
    sheet.drag([{ y: 130 }], { duration: 100 });
    await waitSchedule();
    expect(sheet.position.get()).toBe(300);
    expect(targets).toEqual([]);
  });

  it("does not drag a vertical sheet until 500ms after it starts opening", async () => {
    const sheet = await renderEnteredSheet();
    sheet.drag([{ y: 130 }], { wait: OPEN_LOCK - 1, duration: 0 });
    await waitSchedule();
    expect(sheet.position.get()).toBe(300);
    expect(targets).toEqual([]);

    sheet.drag([{ y: 130 }], { wait: 1 });
    await waitSchedule();
    expect(sheet.position.get()).toBe(170);
    expect(targets).toEqual([0]);
  });

  it("ignores a gesture that starts along the cross axis", async () => {
    const sheet = await renderEnteredSheet();
    sheet.drag([
      { x: 30, y: 0 },
      { x: 30, y: 130 },
    ]);
    await waitSchedule();
    expect(sheet.position.get()).toBe(300);
    expect(targets).toEqual([]);
  });
});

describe("active snap change", () => {
  // snapPoints [300, 500, 700] opens at index 0.
  function finish(target: number) {
    return runOnMainThread((value: number) => {
      "main thread";
      (globalThis as TestGlobals).__sheetTestMotion.finish(value);
    })(target);
  }

  async function renderSheet() {
    const events: string[] = [];
    const ref = createRef<SheetRootRef>();
    const { container } = render(
      <SheetRoot
        ref={ref}
        defaultShow
        snapPoints={[300, 500, 700]}
        screenHeight={800}
        onActiveSnapChange={(index, value) => events.push(`active ${index} ${value}`)}
        onSnapChange={(index, value) => events.push(`snap ${index} ${value}`)}
      >
        <SheetContent className="sheet-outer" />
      </SheetRoot>,
      { enableMainThread: true, enableBackgroundThread: true },
    );
    await waitSchedule();
    const position = [...pending.keys()][0];
    if (!position) throw new Error("Expected the sheet to start entering");
    const target = container.querySelector(".sheet-outer");
    if (!target || !ref.current) throw new Error("Expected the sheet to mount");
    const sheetRef = ref.current;
    return {
      events,
      position,
      ref: sheetRef,
      async drag(y: number) {
        advance(OPEN_LOCK);
        fireEvent.touchstart(target, { detail: { x: 0, y: 0 } });
        fireEvent.touchmove(target, { detail: { x: 0, y } });
        advance(1000);
        fireEvent.touchend(target, { detail: { x: 0, y } });
        await waitSchedule();
      },
      async settle(value: number) {
        await finish(value);
        await waitSchedule();
      },
    };
  }

  it("reports the entry snap when the sheet starts opening", async () => {
    const sheet = await renderSheet();
    expect(sheet.events).toEqual(["active 0 300"]);
    await sheet.settle(300);
    expect(sheet.events).toEqual(["active 0 300"]);
  });

  it("reports a drag release target when the animation starts and onSnapChange after it ends", async () => {
    const sheet = await renderSheet();
    await sheet.settle(300);
    await sheet.drag(-200);
    expect(sheet.position.get()).toBe(500);
    expect(sheet.events).toEqual(["active 0 300", "active 1 500"]);
    await sheet.settle(500);
    expect(sheet.events).toEqual(["active 0 300", "active 1 500", "snap 1 500"]);
  });

  it("does not report a drag released back to the same snap point", async () => {
    const sheet = await renderSheet();
    await sheet.settle(300);
    await sheet.drag(50);
    expect(targets.at(-1)).toBe(300);
    await sheet.settle(300);
    expect(sheet.events).toEqual(["active 0 300"]);
  });

  it("reports only the new target when a snap interrupts another", async () => {
    const sheet = await renderSheet();
    await sheet.settle(300);
    sheet.ref.snapTo(1);
    await waitSchedule();
    sheet.ref.expand();
    await waitSchedule();
    expect(sheet.events).toEqual(["active 0 300", "active 1 500", "active 2 700"]);
    await sheet.settle(700);
    expect(sheet.events).toEqual(["active 0 300", "active 1 500", "active 2 700", "snap 2 700"]);
  });

  it("does not report a close, and reports the entry snap again on reopen", async () => {
    const sheet = await renderSheet();
    await sheet.settle(300);
    sheet.ref.close();
    await waitSchedule();
    expect(targets.at(-1)).toBe(0);
    await sheet.settle(0);
    expect(sheet.events).toEqual(["active 0 300"]);
    sheet.ref.open();
    await waitSchedule();
    expect(sheet.events).toEqual(["active 0 300", "active 0 300"]);
  });
});

describe("drag release", () => {
  type ReleaseGlobals = typeof globalThis & { __sheetReleaseInfo?: SheetReleaseInfo };

  function finish(target: number) {
    return runOnMainThread((value: number) => {
      "main thread";
      (globalThis as TestGlobals).__sheetTestMotion.finish(value);
    })(target);
  }

  // snapPoints [300, 500, 700] opens at 300 on screenHeight 800, so a single-step drag stays under 320px.
  async function renderSheet(
    props: {
      snapToSequentialPoint?: boolean;
      enableDragToClose?: boolean;
      resolveRelease?: (info: SheetReleaseInfo) => SheetReleaseDecision;
      onPositionChange?: (position: number) => void;
    } = {},
  ) {
    const onOpenChange = rs.fn();
    const active: number[] = [];
    const { container } = render(
      <BottomSheetRoot
        defaultOpen
        snapPoints={[300, 500, 700]}
        screenHeight={800}
        onOpenChange={onOpenChange}
        onActiveSnapChange={(index) => active.push(index)}
        {...props}
      >
        <BottomSheetContent className="sheet-outer" />
      </BottomSheetRoot>,
      { enableMainThread: true, enableBackgroundThread: true },
    );
    await waitSchedule();
    const position = [...pending.keys()][0];
    if (!position) throw new Error("Expected the sheet to start entering");
    await finish(300);
    await waitSchedule();
    const target = container.querySelector(".sheet-outer");
    if (!target) throw new Error("Expected the drag target to mount");
    targets.length = 0;
    active.length = 0;
    advance(OPEN_LOCK);
    return {
      position,
      onOpenChange,
      active,
      /** Releases `duration` ms after touchstart. */
      async drag(y: number, { duration = 1000, cancel = false } = {}) {
        fireEvent.touchstart(target, { detail: { x: 0, y: 0 } });
        fireEvent.touchmove(target, { detail: { x: 0, y } });
        advance(duration);
        if (cancel) fireEvent.touchcancel(target, { detail: { x: 0, y } });
        else fireEvent.touchend(target, { detail: { x: 0, y } });
        await waitSchedule();
      },
    };
  }

  function releaseInfo() {
    return runOnMainThread(() => {
      "main thread";
      const info = (globalThis as ReleaseGlobals).__sheetReleaseInfo;
      delete (globalThis as ReleaseGlobals).__sheetReleaseInfo;
      return info;
    })();
  }

  it("closes from where it was released when the resolver returns close", async () => {
    const sheet = await renderSheet({
      resolveRelease: () => {
        "main thread";
        return { close: true };
      },
    });
    await sheet.drag(-100);
    expect(targets).toEqual([0]);
    expect(sheet.onOpenChange.mock.calls).toEqual([[false, { reason: "drag" }]]);
  });

  it("snaps to the index the resolver returns over the default decision", async () => {
    const sheet = await renderSheet({
      resolveRelease: () => {
        "main thread";
        return { snap: 2 };
      },
    });
    // Without the resolver this fast downward release closes the sheet.
    await sheet.drag(20, { duration: 5 });
    expect(targets).toEqual([700]);
    expect(sheet.active).toEqual([2]);
    expect(sheet.onOpenChange).not.toHaveBeenCalled();
  });

  it("falls back to the default decision when the resolver returns undefined", async () => {
    const sheet = await renderSheet({
      resolveRelease: (info) => {
        "main thread";
        (globalThis as ReleaseGlobals).__sheetReleaseInfo = info;
        return undefined;
      },
    });
    await sheet.drag(-180);
    expect(targets).toEqual([500]);
    expect(sheet.active).toEqual([1]);
    expect(await releaseInfo()).toEqual({
      index: 0,
      offset: 480,
      delta: 180,
      velocity: 180,
      canceled: false,
    });
  });

  it("reports a touchcancel to the resolver", async () => {
    const sheet = await renderSheet({
      resolveRelease: (info) => {
        "main thread";
        (globalThis as ReleaseGlobals).__sheetReleaseInfo = info;
        return undefined;
      },
    });
    await sheet.drag(60, { cancel: true });
    expect(await releaseInfo()).toMatchObject({
      index: 0,
      offset: 240,
      delta: -60,
      canceled: true,
    });
    expect(targets).toEqual([300]);
  });

  it("reports the sheet position on the main thread while it drags and snaps", async () => {
    type PositionGlobals = typeof globalThis & { __sheetPositions?: number[] };
    const sheet = await renderSheet({
      onPositionChange: (position) => {
        "main thread";
        ((globalThis as PositionGlobals).__sheetPositions ??= []).push(position);
      },
    });
    const positions = () =>
      runOnMainThread(() => {
        "main thread";
        const recorded = (globalThis as PositionGlobals).__sheetPositions ?? [];
        (globalThis as PositionGlobals).__sheetPositions = [];
        return recorded;
      })();
    expect((await positions()).at(-1)).toBe(300);
    await sheet.drag(-180);
    expect(await positions()).toEqual([480]);
    await finish(500);
    expect(await positions()).toEqual([500]);
  });

  it("reports the position a horizontal sheet draws past its opened size", async () => {
    type PositionGlobals = typeof globalThis & { __sheetPositions?: number[] };
    const sheet = await setup({
      side: "right",
      snapPoints: [300],
      onPositionChange: (position) => {
        "main thread";
        ((globalThis as PositionGlobals).__sheetPositions ??= []).push(position);
      },
    });
    await sheet.frame(320);
    const positions = await runOnMainThread(() => {
      "main thread";
      const recorded = (globalThis as PositionGlobals).__sheetPositions ?? [];
      (globalThis as PositionGlobals).__sheetPositions = [];
      return recorded;
    })();
    expect(positions).toEqual([320]);
  });

  it("snaps to the nearest point on a slow release and does not close", async () => {
    const sheet = await renderSheet();
    await sheet.drag(250);
    expect(sheet.position.get()).toBe(50);
    expect(targets).toEqual([300]);
    expect(sheet.onOpenChange).not.toHaveBeenCalled();
  });

  it("moves one snap point on a fast release", async () => {
    const sheet = await renderSheet();
    // 50px in 100ms = 500px/s, faster than the 400px/s single-step velocity threshold.
    await sheet.drag(-50, { duration: 100 });
    expect(targets).toEqual([500]);
    expect(sheet.active).toEqual([1]);
  });

  it("closes on a fast downward release from the lowest snap point", async () => {
    const sheet = await renderSheet();
    await sheet.drag(50, { duration: 100 });
    expect(targets).toEqual([0]);
    expect(sheet.onOpenChange.mock.calls).toEqual([[false, { reason: "drag" }]]);
  });

  it("snaps to the lowest point on a fast downward release when enableDragToClose is false", async () => {
    const sheet = await renderSheet({ enableDragToClose: false });
    await sheet.drag(50, { duration: 100 });
    expect(sheet.position.get()).toBe(300);
    expect(targets).toEqual([300]);
    expect(sheet.onOpenChange).not.toHaveBeenCalled();
  });

  it("jumps to the highest snap point on a very fast upward release", async () => {
    const sheet = await renderSheet();
    // 20px in 5ms = 4000px/s, faster than the 2000px/s skip-snap velocity threshold.
    await sheet.drag(-20, { duration: 5 });
    expect(targets).toEqual([700]);
    expect(sheet.active).toEqual([2]);
  });

  it("closes on a very fast downward release", async () => {
    const sheet = await renderSheet();
    await sheet.drag(20, { duration: 5 });
    expect(targets).toEqual([0]);
  });

  it("moves one snap point on a very fast release when snapToSequentialPoint is true", async () => {
    const sheet = await renderSheet({ snapToSequentialPoint: true });
    await sheet.drag(-20, { duration: 5 });
    expect(targets).toEqual([500]);
    expect(sheet.active).toEqual([1]);
  });

  it("does not drag for 500ms after it snaps to its highest point", async () => {
    const sheet = await renderSheet();
    await sheet.drag(-20, { duration: 5 });
    await finish(700);
    await waitSchedule();
    targets.length = 0;

    advance(OPEN_LOCK - 1);
    await sheet.drag(100, { duration: 0 });
    expect(sheet.position.get()).toBe(700);
    expect(targets).toEqual([]);

    advance(1);
    await sheet.drag(100);
    expect(sheet.position.get()).toBe(600);
  });
});

describe("scroll handoff", () => {
  function List(props: UseBottomSheetScrollHandoffOptions) {
    const handoffProps = useBottomSheetScrollHandoff(props);
    return (
      <scroll-view className="list" scroll-orientation="vertical" {...handoffProps}>
        <view className="list-item" />
      </scroll-view>
    );
  }

  function NoDrag() {
    const noDragProps = useBottomSheetNoDrag();
    return <view className="no-drag" {...noDragProps} />;
  }

  // scroll-view는 testing library의 `fireEvent.scroll` 대상이 아니라 native 이벤트를 직접 보낸다.
  function scrollTo(element: Element, scrollTop: number) {
    const init = { eventType: "bindEvent", eventName: "scroll", detail: { scrollTop } };
    const event = createEvent("bindEvent:scroll", element, init);
    Object.assign(event, init);
    element.dispatchEvent(event);
  }

  // 목록 안에서 시작한 touch가 목록과 시트로 올라가야 한다. testing library는
  // main thread 핸들러에 event를 복사해 넘기며 런타임이 붙이는 `stopPropagation`을 빠뜨리므로 직접 보낸다.
  function touch(element: Element, eventName: string, y: number) {
    const init = { eventType: "bindEvent", eventName, detail: { x: 0, y } };
    const event = createEvent(`bindEvent:${eventName}`, element, { ...init, bubbles: true });
    Object.assign(event, init, {
      stopPropagation: () => Event.prototype.stopPropagation.call(event),
    });
    element.dispatchEvent(event);
  }

  function settle() {
    return runOnMainThread(() => {
      "main thread";
      (globalThis as TestGlobals).__sheetTestMotion.settle();
    })();
  }

  // By default snapPoints [300, 500]. The sheet is fully open at 500 and displaced at 300.
  async function renderSheet(
    options: UseBottomSheetScrollHandoffOptions = {},
    {
      initialSnap = 1,
      snapPoints = [300, 500],
      screenHeight = 800,
    }: { initialSnap?: number; snapPoints?: SheetSnapPoint[]; screenHeight?: number } = {},
  ) {
    const { container } = render(
      <SheetRoot
        defaultShow
        snapPoints={snapPoints}
        initialSnap={initialSnap}
        screenHeight={screenHeight}
      >
        <SheetContent className="sheet-outer" innerClassName="sheet-inner">
          <List {...options} />
          <NoDrag />
        </SheetContent>
      </SheetRoot>,
      { enableMainThread: true, enableBackgroundThread: true },
    );
    await waitSchedule();
    const position = [...pending.keys()][0];
    if (!position) throw new Error("Expected the sheet to start entering");
    await settle();
    await waitSchedule();
    advance(OPEN_LOCK);
    const query = (selector: string) => {
      const element = container.querySelector(selector);
      if (!element) throw new Error(`Expected ${selector} to mount`);
      return element;
    };
    return {
      position,
      query,
      /** `duration` (ms) passes between the last move and the release. */
      drag(selector: string, moves: number[], duration = 0) {
        const target = query(selector);
        touch(target, "touchstart", 0);
        for (const y of moves) touch(target, "touchmove", y);
        advance(duration);
        touch(target, "touchend", moves.at(-1) ?? 0);
      },
    };
  }

  it("leaves a gesture that starts on a scrolled list to the list", async () => {
    const sheet = await renderSheet();
    scrollTo(sheet.query(".list"), 120);
    sheet.drag(".list-item", [10, 50]);
    expect(sheet.position.get()).toBe(500);

    // The owner resets when the gesture ends, so after the scroll lock expires a drag outside the list moves the sheet.
    advance(100);
    sheet.drag(".sheet-outer", [10, 50]);
    expect(sheet.position.get()).toBe(450);
  });

  it("keeps the sheet from dragging for 100ms after the list took a gesture", async () => {
    const sheet = await renderSheet();
    scrollTo(sheet.query(".list"), 120);
    sheet.drag(".list-item", [10, 50]);

    advance(99);
    sheet.drag(".sheet-outer", [10, 50]);
    expect(sheet.position.get()).toBe(500);

    // A blocked move restarts the lock.
    advance(2);
    sheet.drag(".sheet-outer", [10, 50]);
    expect(sheet.position.get()).toBe(500);

    advance(100);
    sheet.drag(".sheet-outer", [10, 50]);
    expect(sheet.position.get()).toBe(450);
  });

  it("leaves a scrolled list the gesture at the highest snap point when the layout rounds the sheet size up", async () => {
    const sheet = await renderSheet({}, { snapPoints: ["45%", "90%"], screenHeight: 844 });
    const highest = (90 / 100) * 844;
    expect(sheet.position.get()).toBe(highest);

    // A 3x screen lays the 759.6px content view out at 759.667px.
    fireEvent.layoutchange(sheet.query(".sheet-inner"), {
      detail: { width: 390, height: 2279 / 3 },
    });
    scrollTo(sheet.query(".list"), 120);
    sheet.drag(".list-item", [10, 50]);
    expect(sheet.position.get()).toBe(highest);
  });

  it("drags the sheet down from a list at its top", async () => {
    const sheet = await renderSheet();
    sheet.drag(".list-item", [10, 50]);
    expect(sheet.position.get()).toBe(450);
  });

  it("leaves an upward gesture from a list at its top to the list", async () => {
    const sheet = await renderSheet();
    sheet.drag(".list-item", [-10, -50]);
    expect(sheet.position.get()).toBe(500);
  });

  it("judges a gesture on the list as the sheet's when the list does not scroll", async () => {
    const sheet = await renderSheet({ scrollEnabled: false });
    expect(sheet.query(".list").getAttribute("enable-scroll")).toBe("false");
    scrollTo(sheet.query(".list"), 120);
    sheet.drag(".list-item", [10, 50]);
    expect(sheet.position.get()).toBe(450);
  });

  it("ignores a gesture that starts in a no-drag area", async () => {
    const sheet = await renderSheet();
    sheet.drag(".no-drag", [10, 50]);
    expect(sheet.position.get()).toBe(500);
  });

  it("drags a displaced sheet with any gesture on the list, but not one in a no-drag area", async () => {
    const sheet = await renderSheet({}, { initialSnap: 0 });
    scrollTo(sheet.query(".list"), 120);
    sheet.drag(".list-item", [10, 50], 1000);
    expect(sheet.position.get()).toBe(250);

    await settle();
    scrollTo(sheet.query(".list"), 0);
    sheet.drag(".list-item", [-10, -50], 1000);
    expect(sheet.position.get()).toBe(350);

    await settle();
    expect(sheet.position.get()).toBe(300);
    sheet.drag(".no-drag", [10, 50]);
    expect(sheet.position.get()).toBe(300);
  });

  it("does not drag an outer sheet with a gesture an inner sheet's list or no-drag area takes", async () => {
    // The outer sheet is displaced at 300, so it would take any gesture that reached it.
    const { container } = render(
      <SheetRoot defaultShow snapPoints={[300, 500]} screenHeight={800}>
        <SheetContent>
          <SheetRoot defaultShow snapPoints={[200, 400]} initialSnap={1} screenHeight={800}>
            <SheetContent>
              <List />
              <NoDrag />
            </SheetContent>
          </SheetRoot>
        </SheetContent>
      </SheetRoot>,
      { enableMainThread: true, enableBackgroundThread: true },
    );
    await waitSchedule();
    const positions = [...pending.keys()];
    expect(positions).toHaveLength(2);
    await settle();
    await waitSchedule();
    advance(OPEN_LOCK);
    const query = (selector: string) => container.querySelector(selector)!;
    const values = () => positions.map((position) => position.get()).sort((a, b) => a - b);
    function drag(selector: string, moves: number[]) {
      const target = query(selector);
      touch(target, "touchstart", 0);
      for (const y of moves) touch(target, "touchmove", y);
      touch(target, "touchend", moves.at(-1) ?? 0);
    }

    scrollTo(query(".list"), 120);
    drag(".list-item", [10, 50]);
    expect(values()).toEqual([300, 400]);

    drag(".no-drag", [10, 50]);
    expect(values()).toEqual([300, 400]);
  });

  it("does not drag an outer sheet with a gesture on a handle-only inner sheet's list or no-drag area", async () => {
    const { container } = render(
      <SheetRoot defaultShow snapPoints={[300, 500]} screenHeight={800}>
        <SheetContent>
          <SheetRoot defaultShow handleOnly snapPoints={[200, 400]} screenHeight={800}>
            <SheetContent>
              <List />
              <NoDrag />
            </SheetContent>
          </SheetRoot>
        </SheetContent>
      </SheetRoot>,
      { enableMainThread: true, enableBackgroundThread: true },
    );
    await waitSchedule();
    const positions = [...pending.keys()];
    expect(positions).toHaveLength(2);
    await settle();
    await waitSchedule();
    advance(OPEN_LOCK);
    const query = (selector: string) => container.querySelector(selector)!;
    const values = () => positions.map((position) => position.get()).sort((a, b) => a - b);
    function drag(selector: string, moves: number[]) {
      const target = query(selector);
      touch(target, "touchstart", 0);
      for (const y of moves) touch(target, "touchmove", y);
      touch(target, "touchend", moves.at(-1) ?? 0);
    }

    scrollTo(query(".list"), 120);
    drag(".list-item", [10, 50]);
    expect(values()).toEqual([200, 300]);

    scrollTo(query(".list"), 0);
    drag(".list-item", [10, 50]);
    expect(values()).toEqual([200, 300]);

    drag(".no-drag", [10, 50]);
    expect(values()).toEqual([200, 300]);
  });

  it("drags only a displaced inner sheet with a gesture on its list", async () => {
    const { container } = render(
      <SheetRoot defaultShow snapPoints={[300, 500]} screenHeight={800}>
        <SheetContent>
          <SheetRoot defaultShow snapPoints={[200, 400]} screenHeight={800}>
            <SheetContent>
              <List />
            </SheetContent>
          </SheetRoot>
        </SheetContent>
      </SheetRoot>,
      { enableMainThread: true, enableBackgroundThread: true },
    );
    await waitSchedule();
    const positions = [...pending.keys()];
    await settle();
    await waitSchedule();
    advance(OPEN_LOCK);
    const target = container.querySelector(".list-item")!;
    scrollTo(container.querySelector(".list")!, 120);
    touch(target, "touchstart", 0);
    for (const y of [10, 50]) touch(target, "touchmove", y);
    touch(target, "touchend", 50);
    expect(positions.map((position) => position.get()).sort((a, b) => a - b)).toEqual([150, 300]);
  });

  it("claims in the same move the list hands the gesture over, whatever its distance", async () => {
    const sheet = await renderSheet();
    sheet.drag(".list-item", [100]);
    expect(sheet.position.get()).toBe(400);
  });
});

describe("deprecated drag props", () => {
  it("warns once per deprecated prop that is passed", async () => {
    resetDeprecatedSheetPropWarnings();
    const warn = rs.spyOn(console, "warn").mockImplementation(() => {});
    const ui = (dismissThreshold: number) => (
      <SheetRoot
        defaultShow
        snapPoints={[300]}
        dismissThreshold={dismissThreshold}
        flingEnabled={false}
        claimedGestureAngles={[[-134, -46]]}
        rubberBand={false}
      >
        <SheetContent />
      </SheetRoot>
    );
    const view = render(ui(0.15), { enableMainThread: true, enableBackgroundThread: true });
    await waitSchedule();
    view.rerender(ui(0.2));
    await waitSchedule();
    expect(warn).toHaveBeenCalledTimes(4);
    warn.mockRestore();
  });

  it("does not warn without deprecated props", async () => {
    resetDeprecatedSheetPropWarnings();
    const warn = rs.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <SheetRoot defaultShow snapPoints={[300]} closeThreshold={0.3} snapToSequentialPoint>
        <SheetContent />
      </SheetRoot>,
      { enableMainThread: true, enableBackgroundThread: true },
    );
    await waitSchedule();
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("sheet layer measurement", () => {
  function renderSheet(props: { screenHeight?: number; side?: "bottom" | "right" } = {}) {
    const { container } = render(
      <SheetRoot defaultShow snapPoints={["50%"]} {...props}>
        <SheetView className="sheet-layer">
          <SheetContent className="sheet-outer" />
        </SheetView>
      </SheetRoot>,
      { enableMainThread: true, enableBackgroundThread: true },
    );
    const layer = container.querySelector(".sheet-layer");
    const outer = container.querySelector(".sheet-outer");
    if (!layer || !outer) throw new Error("Expected the sheet layer to mount");
    const [heightProbe, widthProbe] = Array.from(layer.children);
    if (!heightProbe || !widthProbe) throw new Error("Expected the layer probes to mount");
    return {
      outer: outer as HTMLElement,
      measure: (width: number, height: number) => {
        fireEvent.layoutchange(heightProbe, { detail: { width: 0, height } });
        fireEvent.layoutchange(widthProbe, { detail: { width, height: 0 } });
      },
    };
  }

  it("waits for the layer size before entering at a percentage snap point", async () => {
    const { outer, measure } = renderSheet();
    await waitSchedule();
    expect(targets).toEqual([]);
    expect(outer.style.width).toBe("100vw");
    expect(outer.style.height).toBe("150vh");

    await expectRenderSnapshot(() => measure(757, 844), "layer layout");
    expect(targets).toEqual([422]);
    expect(outer.style.width).toBe("757px");
    expect(outer.style.height).toBe("1266px");
  });

  it("measures the cross axis for a horizontal sheet", async () => {
    const { outer, measure } = renderSheet({ side: "right" });
    await waitSchedule();
    expect(targets).toEqual([]);

    measure(400, 844);
    await waitSchedule();
    expect(targets).toEqual([200]);
    expect(outer.style.width).toBe("600px");
    expect(outer.style.height).toBe("844px");
  });

  it("keeps a consumer screenHeight over the measured layer", async () => {
    const { measure } = renderSheet({ screenHeight: 600 });
    await waitSchedule();
    expect(targets).toEqual([300]);

    measure(757, 844);
    await waitSchedule();
    expect(targets).toEqual([300]);
  });

  it("keeps an opened fit sheet in place when the measured layer re-renders its style", async () => {
    const { container } = render(
      <SheetRoot defaultShow>
        <SheetView className="sheet-layer">
          <SheetContent className="sheet-outer" innerClassName="sheet-inner" />
        </SheetView>
      </SheetRoot>,
      { enableMainThread: true, enableBackgroundThread: true },
    );
    await waitSchedule();
    const layer = container.querySelector(".sheet-layer");
    const outer = container.querySelector(".sheet-outer") as HTMLElement | null;
    const inner = container.querySelector(".sheet-inner");
    if (!layer || !outer || !inner) throw new Error("Expected the sheet to mount");
    const [heightProbe, widthProbe] = Array.from(layer.children);
    if (!heightProbe || !widthProbe) throw new Error("Expected the layer probes to mount");

    // skipAnimation 시트처럼 내용 layout으로 먼저 열린 뒤 레이어 측정값이 도착한다.
    fireEvent.layoutchange(inner, { detail: { width: 757, height: 300 } });
    await runOnMainThread(() => {
      "main thread";
      (globalThis as TestGlobals).__sheetTestMotion.finish(300);
    })();
    await waitSchedule();
    expect(outer.style.transform).toBe("translate(0px, -300px)");

    fireEvent.layoutchange(heightProbe, { detail: { width: 0, height: 844 } });
    fireEvent.layoutchange(widthProbe, { detail: { width: 757, height: 0 } });
    await waitSchedule();
    expect(outer.style.height).toBe("1266px");
    // 인라인 style 갱신은 기존 인라인 style을 모두 지우므로, main thread가 적용한 위치를 다시 적용해야 한다.
    expect(outer.style.transform).toBe("translate(0px, -300px)");
  });

  it("limits the content view to the ranged fit sizes and keeps the dragged snap point on a tie", async () => {
    const active: number[] = [];
    const ref = createRef<SheetRootRef>();
    const { container } = render(
      <SheetRoot
        ref={ref}
        defaultShow
        screenHeight={800}
        snapPoints={[
          { fit: true, min: 320, max: "50%" },
          { fit: true, min: 200, max: 600 },
        ]}
        onActiveSnapChange={(index) => active.push(index)}
      >
        <SheetContent className="sheet-outer" innerClassName="sheet-inner" />
      </SheetRoot>,
      { enableMainThread: true, enableBackgroundThread: true },
    );
    await waitSchedule();
    const outer = container.querySelector(".sheet-outer");
    const inner = container.querySelector(".sheet-inner") as HTMLElement | null;
    if (!outer || !inner || !ref.current) throw new Error("Expected the sheet to mount");
    expect(inner.style.minHeight).toBe("320px");
    expect(inner.style.maxHeight).toBe("600px");

    // 내용이 min보다 작아 두 지점이 모두 320이 된다.
    fireEvent.layoutchange(inner, { detail: { width: 400, height: 320 } });
    await waitSchedule();
    await runOnMainThread(() => {
      "main thread";
      (globalThis as TestGlobals).__sheetTestMotion.finish(320);
    })();
    ref.current.snapTo(1);
    await waitSchedule();
    expect(active).toEqual([0, 1]);

    advance(OPEN_LOCK);
    fireEvent.touchstart(outer, { detail: { x: 0, y: 0 } });
    fireEvent.touchmove(outer, { detail: { x: 0, y: 30 } });
    advance(1000);
    fireEvent.touchend(outer, { detail: { x: 0, y: 30 } });
    await waitSchedule();
    expect(targets.at(-1)).toBe(320);
    expect(active).toEqual([0, 1]);
  });

  it("keeps the last size when a hidden layer reports zero", async () => {
    const { outer, measure } = renderSheet();
    measure(757, 844);
    await waitSchedule();
    measure(0, 0);
    await waitSchedule();
    expect(outer.style.height).toBe("1266px");
  });
});
