import { describe, expect, it, mock } from "bun:test";
import type { Schedule } from "./behaviors";
import { createSnackbarPrimitive, type SnackbarItem } from "./snackbar";

interface Item extends SnackbarItem {
  id: string;
}

function setUp(options: Parameters<ReturnType<typeof createSnackbarPrimitive>["create"]>[0] = {}) {
  let now = 0;
  const timers = new Set<{ at: number; callback: () => void }>();

  const schedule: Schedule = (callback, ms) => {
    const timer = { at: now + ms, callback };
    timers.add(timer);
    return () => timers.delete(timer);
  };

  const instance = createSnackbarPrimitive<Item>(schedule).create(options);

  // Mirrors the platform contract: call `advance` after every commit that changed `phase` or
  // `current`, and cancel the previous call's timer first.
  let last = instance.get();
  let cancel = instance.api.advance();

  instance.subscribe(() => {
    const state = instance.get();
    if (state.phase === last.phase && state.current === last.current) return;
    last = state;
    cancel();
    cancel = instance.api.advance();
  });

  const tick = (ms: number) => {
    now += ms;

    for (const timer of [...timers].sort((a, b) => a.at - b.at)) {
      if (timer.at > now || !timers.has(timer)) continue;
      timers.delete(timer);
      timer.callback();
    }
  };

  const shown = () => {
    const { phase, current, queue } = instance.get();
    return { phase, current: current?.id ?? null, queue: queue.map((item) => item.id) };
  };

  return { instance, tick, shown };
}

describe("createSnackbarPrimitive", () => {
  it("dismisses after the timeout, calls onClose once on removal, then shows the next item", () => {
    const onClose = mock(() => {});
    const { instance, tick, shown } = setUp({ strategy: "queued" });

    instance.api.push({ id: "a", timeout: 1000, removeDelay: 100, onClose });
    instance.api.push({ id: "b" });
    expect(shown()).toEqual({ phase: "active", current: "a", queue: ["b"] });

    tick(999);
    expect(shown().phase).toBe("active");
    tick(1);
    expect(shown().phase).toBe("dismissing");

    tick(100);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(shown()).toEqual({ phase: "active", current: "b", queue: [] });

    tick(4000);
    tick(200);
    expect(shown()).toEqual({ phase: "inactive", current: null, queue: [] });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("replaces the current item and the queue with an immediate push", () => {
    const { instance, tick, shown } = setUp({ strategy: "queued" });

    instance.api.push({ id: "a" });
    instance.api.push({ id: "b" });
    instance.api.push({ id: "c", strategy: "immediate" });
    expect(shown()).toEqual({ phase: "dismissing", current: "a", queue: ["c"] });

    instance.api.push({ id: "d", strategy: "immediate" });
    expect(shown()).toEqual({ phase: "dismissing", current: "a", queue: ["d"] });

    tick(200);
    expect(shown()).toEqual({ phase: "active", current: "d", queue: [] });
  });

  it("keeps the queue when a queued push lands between removal and the next advance", () => {
    const fired: (() => void)[] = [];

    const instance = createSnackbarPrimitive<Item>((callback) => {
      fired.push(callback);
      return () => {};
    }).create({ strategy: "queued" });

    instance.api.push({ id: "a" });
    instance.api.push({ id: "b" });
    instance.api.dismiss();
    instance.api.advance();
    fired[0]?.();
    expect(instance.get().phase).toBe("inactive");

    instance.api.push({ id: "c" });
    instance.api.advance();
    expect(instance.get().current?.id).toBe("b");
    expect(instance.get().queue.map((item) => item.id)).toEqual(["c"]);
  });

  it("holds a paused item and restarts the full timeout on resume", () => {
    const { instance, tick, shown } = setUp();

    instance.api.push({ id: "a", timeout: 1000 });
    tick(900);
    expect(instance.api.pause()).toBe(true);
    tick(5000);
    expect(shown().phase).toBe("paused");

    expect(instance.api.resume()).toBe(true);
    tick(999);
    expect(shown().phase).toBe("active");
    tick(1);
    expect(shown().phase).toBe("dismissing");
  });

  it("does not pause without pauseOnInteraction", () => {
    const { instance } = setUp({ pauseOnInteraction: false });

    instance.api.push({ id: "a" });
    expect(instance.api.pause()).toBe(false);
    expect(instance.get().phase).toBe("active");
  });

  it("ignores a timer that outlives the phase or item it was scheduled for", () => {
    const fired: (() => void)[] = [];

    const instance = createSnackbarPrimitive<Item>((callback) => {
      fired.push(callback);
      return () => {};
    }).create({ strategy: "queued" });

    const onClose = mock(() => {});
    instance.api.push({ id: "a", onClose });
    instance.api.push({ id: "b" });
    instance.api.advance();
    instance.api.dismiss();
    instance.api.advance();

    const [dismissA, removeA] = fired;
    removeA?.();
    instance.api.advance();
    expect(instance.get().current?.id).toBe("b");

    dismissA?.();
    removeA?.();
    expect(instance.get().phase).toBe("active");
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
