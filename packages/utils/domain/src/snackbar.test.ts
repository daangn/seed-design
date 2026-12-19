import { describe, expect, it } from "bun:test";
import { createInitialSnackbarState, stepSnackbar } from "./snackbar";

describe("stepSnackbar", () => {
  it("handles immediate replacement through dismissing phase", () => {
    const s0 = createInitialSnackbarState<string>();
    const s1 = stepSnackbar(s0, { type: "enqueue", item: "first", strategy: "immediate" });
    expect(s1).toEqual({ phase: "active", current: "first", queue: [] });

    const s2 = stepSnackbar(s1, { type: "enqueue", item: "second", strategy: "immediate" });
    expect(s2).toEqual({ phase: "dismissing", current: "first", queue: ["second"] });

    // Another immediate push while dismissing overwrites pending replacement
    const s3 = stepSnackbar(s2, { type: "enqueue", item: "third", strategy: "immediate" });
    expect(s3).toEqual({ phase: "dismissing", current: "first", queue: ["third"] });

    const s4 = stepSnackbar(s3, { type: "removeComplete" });
    expect(s4).toEqual({ phase: "active", current: "third", queue: [] });
  });

  it("handles queued FIFO promotion, pause/resume, and full drain to inactive", () => {
    const s1 = stepSnackbar(createInitialSnackbarState<string>(), {
      type: "enqueue",
      item: "a",
      strategy: "queued",
    });

    const s2 = stepSnackbar(s1, { type: "enqueue", item: "b", strategy: "queued" });
    expect(s2).toEqual({ phase: "active", current: "a", queue: ["b"] });

    const pausedDisabled = stepSnackbar(s2, { type: "pause", enabled: false });
    expect(pausedDisabled).toBe(s2);

    const paused = stepSnackbar(s2, { type: "pause" });
    expect(paused.phase).toBe("paused");

    const resumed = stepSnackbar(paused, { type: "resume" });
    expect(resumed.phase).toBe("active");

    const dismissing = stepSnackbar(resumed, { type: "dismiss" });
    expect(dismissing.phase).toBe("dismissing");

    const promoted = stepSnackbar(dismissing, { type: "removeComplete" });
    expect(promoted).toEqual({ phase: "active", current: "b", queue: [] });

    const done = stepSnackbar(stepSnackbar(promoted, { type: "dismiss" }), {
      type: "removeComplete",
    });

    expect(done).toEqual({ phase: "inactive", current: null, queue: [] });
  });
});
