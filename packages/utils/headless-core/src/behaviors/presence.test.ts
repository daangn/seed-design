import { describe, expect, it } from "bun:test";
import { primitive } from "../compose";
import { createPresence, type PresencePhase, type Schedule } from "./presence";
import { createToggle } from "./toggle";

// Phases correspond to floating-ui `useTransitionStatus` statuses on the web:
//
// | floating-ui | presence   |
// | ----------- | ---------- |
// | unmounted   | `left`     |
// | initial     | `entering` |
// | open        | `entered`  |
// | close       | `leaving`  |

interface Options {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function createFakeScheduler() {
  const tasks: { callback: () => void; ms: number; cancelled: boolean }[] = [];

  const schedule: Schedule = (callback, ms) => {
    const task = { callback, ms, cancelled: false };
    tasks.push(task);

    return () => {
      task.cancelled = true;
    };
  };

  const fire = () => {
    for (const task of tasks.splice(0)) if (!task.cancelled) task.callback();
  };

  return { schedule, tasks, fire };
}

function setup(options: Options = {}) {
  const scheduler = createFakeScheduler();

  const presence = primitive<Options>("presence")
    .use(createToggle("open"))
    .use(createPresence("open", { exitFallbackMs: 200, schedule: scheduler.schedule }))
    .define({
      api: ({ open, presence }) => ({ ...presence, setOpen: open.set }),
    });

  const instance = presence.create(options);

  const snapshot = (): { mounted: boolean; phase: PresencePhase; openEpoch: number } => {
    const { mounted, phase, openEpoch } = instance.get();
    return { mounted, phase, openEpoch };
  };

  return { instance, api: instance.api, scheduler, snapshot };
}

describe("createPresence", () => {
  it("moves through entering, entered, leaving, and left as each animation settles", () => {
    const { api, snapshot } = setup();
    expect(snapshot()).toEqual({ mounted: false, phase: "left", openEpoch: 0 });

    api.setOpen(true);
    expect(snapshot()).toEqual({ mounted: true, phase: "entering", openEpoch: 1 });

    expect(api.settle(1)).toBe(true);
    expect(snapshot()).toEqual({ mounted: true, phase: "entered", openEpoch: 1 });

    api.setOpen(false);
    expect(snapshot()).toEqual({ mounted: true, phase: "leaving", openEpoch: 1 });

    expect(api.settle(1)).toBe(true);
    expect(snapshot()).toEqual({ mounted: false, phase: "left", openEpoch: 1 });
    expect(api.settle(1)).toBe(false);
  });

  it("ignores the settle and fallback of an earlier epoch after reopening mid-exit", () => {
    const { api, scheduler, snapshot } = setup({ defaultOpen: true });
    expect(snapshot()).toEqual({ mounted: true, phase: "entering", openEpoch: 0 });

    api.setOpen(false);
    api.scheduleExitFallback();
    api.setOpen(true);
    expect(snapshot()).toEqual({ mounted: true, phase: "entering", openEpoch: 1 });

    expect(api.settle(0)).toBe(false);
    scheduler.fire();
    expect(snapshot()).toEqual({ mounted: true, phase: "entering", openEpoch: 1 });
  });

  it("settles the exit after exitFallbackMs when no settle arrives", () => {
    const { api, scheduler, snapshot } = setup({ defaultOpen: true });

    api.setOpen(false);
    api.scheduleExitFallback();
    expect(scheduler.tasks.map((task) => task.ms)).toEqual([200]);
    expect(snapshot().phase).toBe("leaving");

    scheduler.fire();
    expect(snapshot()).toEqual({ mounted: false, phase: "left", openEpoch: 0 });
  });

  it("waits the given ms instead of exitFallbackMs", () => {
    const { api, scheduler } = setup({ defaultOpen: true });

    api.setOpen(false);
    api.scheduleExitFallback(350);
    expect(scheduler.tasks.map((task) => task.ms)).toEqual([350]);
  });

  it("schedules no fallback unless leaving and stops a cancelled one", () => {
    const { api, scheduler, snapshot } = setup({ defaultOpen: true });

    api.scheduleExitFallback()();
    expect(scheduler.tasks).toHaveLength(0);

    api.setOpen(false);
    api.scheduleExitFallback()();
    scheduler.fire();
    expect(snapshot().phase).toBe("leaving");
  });

  it("ignores unmount while open and unmounts immediately once closed", () => {
    const { api, snapshot } = setup({ defaultOpen: true });

    expect(api.unmount()).toBe(false);
    expect(snapshot()).toEqual({ mounted: true, phase: "entering", openEpoch: 0 });

    api.setOpen(false);
    expect(api.unmount()).toBe(true);
    expect(snapshot()).toEqual({ mounted: false, phase: "left", openEpoch: 0 });
  });

  it("keeps a settle that arrives before syncControlled commits a controlled change", () => {
    const { instance, snapshot } = setup({ open: false });

    instance.setOptions({ open: true });
    expect(instance.api.settle(1)).toBe(true);
    expect(snapshot()).toEqual({ mounted: true, phase: "entered", openEpoch: 1 });
    instance.syncControlled();
    expect(snapshot()).toEqual({ mounted: true, phase: "entered", openEpoch: 1 });

    instance.setOptions({ open: false });
    expect(instance.api.settle(1)).toBe(true);
    expect(snapshot()).toEqual({ mounted: false, phase: "left", openEpoch: 1 });
    instance.syncControlled();
    expect(snapshot()).toEqual({ mounted: false, phase: "left", openEpoch: 1 });
  });

  it("derives phases from controlled open before syncControlled commits", async () => {
    const { instance, snapshot } = setup({ open: false });

    instance.setOptions({ open: true });
    expect(instance.resolve({ open: true })).toMatchObject({ phase: "entering", openEpoch: 1 });
    instance.syncControlled();
    expect(snapshot()).toEqual({ mounted: true, phase: "entering", openEpoch: 1 });

    instance.api.setOpen(false);
    await Promise.resolve();
    instance.setOptions({ open: false });
    instance.syncControlled();
    expect(snapshot()).toEqual({ mounted: true, phase: "leaving", openEpoch: 1 });
  });
});
