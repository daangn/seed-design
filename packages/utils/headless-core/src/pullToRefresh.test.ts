import { describe, expect, it } from "bun:test";
import { createPullSession, stepPull, type PullConfig } from "./pull";
import { pullIndicatorValue, pullToRefreshPrimitive } from "./pullToRefresh";

const { slots } = pullToRefreshPrimitive.definition;

const config: PullConfig = {
  threshold: 100,
  displacementMultiplier: 1,
  indicatorSize: 0,
  disabled: false,
  hasRefresh: true,
};

describe("pullToRefreshPrimitive", () => {
  it("follows the state effects of the pull session through a refresh", () => {
    const instance = pullToRefreshPrimitive.create({});
    const session = createPullSession();
    const phases: string[] = [];

    const step = (input: Parameters<typeof stepPull>[2]) => {
      for (const effect of stepPull(session, config, input)) {
        if (effect.type !== "state") continue;
        instance.api.syncPhase(effect.state);
        phases.push(slots.root(instance.get(), instance.options()).phase);
      }
    };

    step({ type: "begin", x: 0, y: 0, touchmove: false });
    step({ type: "drag", y: 10 });
    step({ type: "drag", y: 150 });
    step({ type: "end" });
    step({ type: "settle" });

    expect(phases).toEqual(["pulling", "ready", "loading", "idle"]);
  });

  it("drags while pulling or ready and loads only while loading", () => {
    const instance = pullToRefreshPrimitive.create({ disabled: true });
    const read = () => slots.indicator(instance.get(), instance.options());

    expect(read()).toEqual({ phase: "idle", dragging: false, loading: false, disabled: true });
    instance.api.syncPhase("ready");
    expect(read()).toMatchObject({ dragging: true, loading: false });
    instance.api.syncPhase("loading");
    expect(read()).toMatchObject({ dragging: false, loading: true });
  });
});

describe("pullIndicatorValue", () => {
  it("is indeterminate while loading and follows the displacement otherwise", () => {
    expect(pullIndicatorValue("loading", 1)).toBeUndefined();
    expect(pullIndicatorValue("pulling", 0.4)).toBe(40);
  });
});
