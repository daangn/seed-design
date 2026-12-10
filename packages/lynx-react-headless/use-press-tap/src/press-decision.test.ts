import { describe, expect, it } from "@rstest/core";
import {
  PRESS_PULSE_DURATION,
  cancelPress,
  createPressDecision,
  endPress,
  movePress,
  startPress,
  type PressEnvironment,
} from "./press-decision";

function setup() {
  let now = 0;
  let nextId = 0;
  const timers = new Map<number, { at: number; callback: () => void }>();
  const changes: boolean[] = [];

  const env: PressEnvironment = {
    scheduler: {
      setTimeout: (callback, delay) => {
        nextId += 1;
        timers.set(nextId, { at: now + delay, callback });
        return nextId;
      },
      clearTimeout: (handle) => {
        timers.delete(handle as number);
      },
    },
    onPressedChange: (pressed) => changes.push(pressed),
  };

  function advance(ms: number) {
    const until = now + ms;

    for (;;) {
      const due = [...timers.entries()]
        .filter(([, timer]) => timer.at <= until)
        .sort((a, b) => a[1].at - b[1].at)[0];

      if (!due) break;
      timers.delete(due[0]);
      now = due[1].at;
      due[1].callback();
    }

    now = until;
  }

  return { decision: createPressDecision(), env, changes, advance, timers };
}

const DELAY = 150;

describe("press decision", () => {
  it("presses after the delay when held still inside a scroll container", () => {
    const { decision, env, changes, advance } = setup();

    startPress(decision, env, 0, 0, DELAY);
    advance(DELAY - 1);
    expect(changes).toEqual([]);

    movePress(decision, env, 5, 5);
    advance(1);
    expect(changes).toEqual([true]);

    endPress(decision, env);
    expect(changes).toEqual([true, false]);
  });

  it("never presses when scrolling starts before the delay", () => {
    const { decision, env, changes, advance, timers } = setup();

    startPress(decision, env, 0, 0, DELAY);
    advance(50);
    movePress(decision, env, 0, 11);
    advance(DELAY);
    endPress(decision, env);
    advance(PRESS_PULSE_DURATION);

    expect(changes).toEqual([]);
    expect(timers.size).toBe(0);
  });

  it("releases when scrolling starts after the press is shown", () => {
    const { decision, env, changes, advance } = setup();

    startPress(decision, env, 0, 0, DELAY);
    advance(DELAY);
    movePress(decision, env, 0, -11);
    expect(changes).toEqual([true, false]);

    endPress(decision, env);
    expect(changes).toEqual([true, false]);
  });

  it("releases when the touch is cancelled", () => {
    const { decision, env, changes, advance } = setup();

    startPress(decision, env, 0, 0, DELAY);
    advance(DELAY);
    cancelPress(decision, env);
    advance(DELAY);

    expect(changes).toEqual([true, false]);
  });

  it("shows a short press on release for a tap shorter than the delay", () => {
    const { decision, env, changes, advance } = setup();

    startPress(decision, env, 0, 0, DELAY);
    advance(40);
    endPress(decision, env);
    expect(changes).toEqual([true]);

    advance(PRESS_PULSE_DURATION - 1);
    expect(changes).toEqual([true]);
    advance(1);
    expect(changes).toEqual([true, false]);
  });

  it("presses immediately outside scroll containers and ignores movement", () => {
    const { decision, env, changes } = setup();

    startPress(decision, env, 0, 0, 0);
    expect(changes).toEqual([true]);

    movePress(decision, env, 100, 100);
    expect(changes).toEqual([true]);

    endPress(decision, env);
    expect(changes).toEqual([true, false]);
  });

  it("keeps the pulse pressed without a duplicate change when a new touch starts", () => {
    const { decision, env, changes, advance } = setup();

    startPress(decision, env, 0, 0, DELAY);
    endPress(decision, env);
    startPress(decision, env, 0, 0, 0);
    advance(PRESS_PULSE_DURATION);
    endPress(decision, env);

    expect(changes).toEqual([true, false]);
  });
});
