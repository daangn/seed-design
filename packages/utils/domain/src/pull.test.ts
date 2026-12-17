import { describe, expect, it } from "bun:test";
import {
  createPullSession,
  ease,
  PULL_RETURN_DURATION,
  pullIndicatorValue,
  pullReturnAt,
  pullRubberBand,
  pullVisual,
  stepPull,
  type PullConfig,
  type PullEffect,
  type PullInput,
  type PullSession,
} from "./pull";

const config: PullConfig = {
  threshold: 88,
  displacementMultiplier: 0.75,
  indicatorSize: 88,
  disabled: false,
  hasRefresh: true,
};

const reset = { y0: 0, y: -1, displacement: 0, displacementRatio: 0 };

function types(effects: PullEffect[]) {
  return effects.map((effect) => effect.type);
}

function run(session: PullSession, inputs: PullInput[], options = config) {
  return inputs.map((input) => types(stepPull(session, options, input)));
}

/** A contact at y=100 that moved down past the slop and started pulling at y=110. */
function pulling() {
  const session = createPullSession();
  stepPull(session, config, { type: "touchstart" });
  stepPull(session, config, { type: "begin", x: 0, y: 100, touchmove: false });
  stepPull(session, config, { type: "move", x: 0, y: 110, prevented: false });
  return session;
}

function move(
  session: PullSession,
  y: number,
  options: Partial<PullConfig> = {},
  prevented = false,
) {
  return stepPull(session, { ...config, ...options }, { type: "move", x: 0, y, prevented });
}

describe("당김 진입", () => {
  it("방향 판정 전에는 slop 안의 이동을 무시하고, 넘으면 intercept를 한 번 알린다", () => {
    const session = createPullSession();
    stepPull(session, config, { type: "begin", x: 0, y: 100, touchmove: false });
    expect(move(session, 109)).toEqual([]);
    expect(session.contact.decision).toBe("pending");

    expect(move(session, 110)).toEqual([
      { type: "intercept", accepted: true },
      { type: "start", context: { y0: 110, y: 110, displacement: 0, displacementRatio: 0 } },
      { type: "state", state: "pulling" },
      { type: "render", animate: false },
    ]);

    expect(types(move(session, 120))).toEqual(["move", "render"]);
  });

  it("가로 이동, 위쪽 이동, 스크롤 중간, disabled, 보호 영역에서 시작한 contact는 거절한다", () => {
    const cases: [
      x: number,
      y: number,
      scrollTop: number,
      prevented: boolean,
      disabled: boolean,
    ][] = [
      [30, 110, 0, false, false],
      [0, 90, 0, false, false],
      [0, 110, 40, false, false],
      [0, 110, 0, true, false],
      [0, 110, 0, false, true],
    ];

    for (const [x, y, scrollTop, prevented, disabled] of cases) {
      const session = createPullSession();
      const options = { ...config, disabled };
      stepPull(session, options, { type: "scroll", scrollTop });
      stepPull(session, options, { type: "begin", x: 0, y: 100, touchmove: false });

      expect(stepPull(session, options, { type: "move", x, y, prevented })).toEqual([
        { type: "intercept", accepted: false },
      ]);

      expect(stepPull(session, config, { type: "move", x: 0, y: 300, prevented: false })).toEqual(
        [],
      );

      expect(session.state).toBe("idle");
    }
  });

  it("같은 터치에서 touchmove로 다시 시작한 gesture는 기존 contact를 잇는다", () => {
    const session = pulling();
    move(session, 150);
    stepPull(session, config, { type: "end" });
    stepPull(session, config, { type: "begin", x: 0, y: 200, touchmove: true });
    expect(session.contact).toMatchObject({ y: 100, decision: "rejected" });
    expect(move(session, 300)).toEqual([]);

    stepPull(session, config, { type: "touchstart" });
    stepPull(session, config, { type: "begin", x: 0, y: 200, touchmove: true });
    expect(session.contact).toMatchObject({ y: 200, decision: "pending" });
  });

  it("판정 전에 끝난 contact는 다음 begin에서 판정을 이어간다", () => {
    const session = createPullSession();
    stepPull(session, config, { type: "begin", x: 0, y: 100, touchmove: false });
    move(session, 105);
    stepPull(session, config, { type: "end" });
    stepPull(session, config, { type: "begin", x: 0, y: 105, touchmove: true });
    expect(types(move(session, 110))).toEqual(["intercept", "start", "state", "render"]);
  });
});

describe("당김 행동", () => {
  it("threshold와 같으면 pulling이며 위에서는 move 다음 ready를 매번 알린다", () => {
    const session = pulling();
    move(session, 198, { displacementMultiplier: 1 });
    expect(session.state).toBe("pulling");
    expect(session.context.displacement).toBe(88);
    expect(types(move(session, 230))).toEqual(["move", "ready", "state", "render"]);
    expect(types(move(session, 240))).toEqual(["move", "ready", "render"]);
    expect(session.context.displacementRatio).toBe(1);
    move(session, 150);
    expect(session.state).toBe("pulling");
  });

  it("위로 넘긴 손가락을 origin이 따라가므로 아래로 되돌릴 때 즉시 다시 이동한다", () => {
    const session = pulling();

    expect(move(session, 80)).toEqual([
      { type: "move", context: { y0: 80, y: 80, displacement: 0, displacementRatio: 0 } },
      { type: "render", animate: false },
    ]);

    move(session, 100);
    expect(session.context.displacement).toBe(15);
  });

  it("보호 영역 안의 이동은 당김을 바꾸지 않고 현재 위치를 다시 그린다", () => {
    const session = pulling();
    move(session, 150);
    const context = session.context;
    expect(move(session, 200, {}, true)).toEqual([{ type: "render", animate: false }]);
    expect(session.context).toBe(context);
  });

  it("ready release는 최종 end 다음 refresh이며 loading 중 모든 입력을 무시한다", () => {
    const session = pulling();
    move(session, 250);

    expect(stepPull(session, config, { type: "end" })).toEqual([
      { type: "end", context: expect.objectContaining({ y0: 110, y: 250, displacementRatio: 1 }) },
      { type: "state", state: "loading" },
      { type: "render", animate: true },
      { type: "refresh" },
    ]);

    expect(session.state).toBe("loading");
    expect(session.context).toEqual({ ...reset, displacement: 88, displacementRatio: 1 });

    expect(
      run(session, [
        { type: "touchstart" },
        { type: "begin", x: 0, y: 50, touchmove: false },
        { type: "move", x: 0, y: 350, prevented: false },
        { type: "end" },
        { type: "cancel" },
      ]),
    ).toEqual([[], [], ["intercept"], [], []]);

    expect(session.state).toBe("loading");
    expect(types(stepPull(session, config, { type: "settle" }))).toEqual(["state", "render"]);
    expect(session.state).toBe("idle");
    expect(session.context).toEqual(reset);
    expect(stepPull(session, config, { type: "settle" })).toEqual([]);
  });

  it("기준 이하 또는 refresh 없는 ready release는 refresh 없이 리셋한다", () => {
    for (const [y, hasRefresh] of [
      [150, true],
      [250, false],
    ] as const) {
      const session = pulling();
      move(session, y);

      expect(types(stepPull(session, { ...config, hasRefresh }, { type: "end" }))).toEqual([
        "end",
        "state",
        "render",
      ]);

      expect(session.state).toBe("idle");
      expect(session.context).toEqual(reset);
      expect(move(session, 500)).toEqual([]);
    }
  });

  it("cancel과 disabled 중단은 end 전에 context를 리셋하고 contact를 제거한다", () => {
    for (const y of [150, 250]) {
      const session = pulling();
      move(session, y);

      expect(stepPull(session, config, { type: "cancel" })).toEqual([
        { type: "end", context: reset },
        { type: "state", state: "idle" },
        { type: "render", animate: true },
      ]);

      expect(session.state).toBe("idle");
      expect(move(session, 500)).toEqual([]);
    }

    expect(stepPull(createPullSession(), config, { type: "cancel" })).toEqual([]);
  });

  it("disabled 상태의 release는 아무것도 하지 않는다", () => {
    const session = pulling();
    move(session, 250);
    expect(stepPull(session, { ...config, disabled: true }, { type: "end" })).toEqual([]);
    expect(session.state).toBe("ready");
  });

  it("Indicator 높이까지 선형이고 이후 저항은 유한한 한계에 접근하며 역방향도 같은 곡선을 따른다", () => {
    const session = pulling();
    const options = { threshold: 100, indicatorSize: 100, displacementMultiplier: 1 };

    const displacementAt = (raw: number) => {
      const effect = move(session, 110 + raw, options)[0];
      if (effect.type !== "move") throw new Error("이동 콜백이 없습니다.");
      return effect.context.displacement;
    };

    expect(displacementAt(25)).toBe(25);
    expect(displacementAt(100)).toBe(100);
    expect(session.state).toBe("pulling");
    const forward = displacementAt(300);
    expect(forward).toBeCloseTo(152.380952, 5);
    expect(session.state).toBe("ready");
    let previous = 100;

    for (const raw of [101, 120, 200, 1000, 100000]) {
      const displacement = displacementAt(raw);
      expect(displacement).toBeGreaterThan(previous);
      expect(displacement).toBeLessThan(200);
      previous = displacement;
    }

    expect(displacementAt(300)).toBe(forward);
    expect(displacementAt(25)).toBe(25);
    expect(session.context.displacementRatio).toBe(0.25);
    expect(session.state).toBe("pulling");
  });

  it("Indicator가 threshold보다 작아도 저항 시작점을 threshold로 두어 ready에 도달한다", () => {
    const session = pulling();
    move(session, 230, { indicatorSize: 24 });
    expect(session.state).toBe("ready");
    expect(session.context.displacement).toBeGreaterThan(88);
    expect(session.context.displacement).toBeLessThan(90);
    expect(session.context.displacementRatio).toBe(1);
  });
});

describe("스크롤 경계", () => {
  it("당김 중 native 스크롤이 최상단을 벗어나면 되돌리게 하고 최상단으로 기록한다", () => {
    const session = pulling();

    expect(stepPull(session, config, { type: "scroll", scrollTop: 12 })).toEqual([
      { type: "resetScroll" },
    ]);

    expect(session.scrollTop).toBe(0);
  });

  it("당김이 아닌 contact의 스크롤은 위치만 기록한다", () => {
    const session = createPullSession();
    expect(stepPull(session, config, { type: "scroll", scrollTop: 12 })).toEqual([]);
    expect(session.scrollTop).toBe(12);
  });
});

describe("시나리오", () => {
  const touch = (moves: [x: number, y: number][]): PullInput[] => [
    { type: "touchstart" },
    { type: "begin", x: 0, y: 100, touchmove: false },
    ...moves.map(([x, y]): PullInput => ({ type: "move", x, y, prevented: false })),
    { type: "end" },
  ];

  it("임계값 직전에서 놓으면 새로고침 없이 돌아간다", () => {
    const session = createPullSession();

    const effects = run(
      session,
      touch([
        [0, 110],
        [0, 180],
        [0, 226],
      ]),
    );

    expect(effects.flat()).not.toContain("ready");
    expect(effects.at(-1)).toEqual(["end", "state", "render"]);
    expect(session.state).toBe("idle");
  });

  it("임계값을 넘겨 놓으면 새로고침하고 settle로 돌아간다", () => {
    const session = createPullSession();

    const effects = run(
      session,
      touch([
        [0, 110],
        [0, 180],
        [0, 240],
      ]),
    );

    expect(effects.at(-2)).toEqual(["move", "ready", "state", "render"]);
    expect(effects.at(-1)).toEqual(["end", "state", "render", "refresh"]);
    expect(run(session, [{ type: "settle" }])).toEqual([["state", "render"]]);
    expect(session.state).toBe("idle");
  });

  it("가로로 스와이프하면 당김을 거절하고 native 제스처에 넘긴다", () => {
    const session = createPullSession();

    const effects = run(
      session,
      touch([
        [20, 105],
        [200, 140],
      ]),
    );

    expect(effects).toEqual([[], [], ["intercept"], [], []]);
    expect(session.state).toBe("idle");
  });

  it("스크롤 중간에서 당기면 당김을 거절하고 native 스크롤에 넘긴다", () => {
    const session = createPullSession();
    stepPull(session, config, { type: "scroll", scrollTop: 300 });

    const effects = run(
      session,
      touch([
        [0, 110],
        [0, 300],
      ]),
    );

    expect(effects).toEqual([[], [], ["intercept"], [], []]);
    expect(session.state).toBe("idle");
  });
});

describe("drag", () => {
  function drag(session: PullSession, y: number, options: Partial<PullConfig> = {}) {
    return stepPull(session, { ...config, ...options }, { type: "drag", y });
  }

  it("방향 판정 없이 origin 아래로 1px만 움직여도 당김을 시작한다", () => {
    const session = createPullSession();
    stepPull(session, config, { type: "begin", x: 0, y: 100, touchmove: false });
    expect(drag(session, 90)).toEqual([]);

    expect(drag(session, 101)).toEqual([
      { type: "start", context: { y0: 101, y: 101, displacement: 0, displacementRatio: 0 } },
      { type: "state", state: "pulling" },
      { type: "render", animate: false },
    ]);

    expect(types(drag(session, 121))).toEqual(["move", "render"]);
    expect(session.context.displacement).toBe(15);
  });

  it("origin이 없거나, 스크롤이 내려가 있거나, disabled이면 시작하지 않는다", () => {
    const noOrigin = createPullSession();
    expect(drag(noOrigin, 300)).toEqual([]);

    const scrolled = createPullSession();
    stepPull(scrolled, config, { type: "begin", x: 0, y: 100, touchmove: false });
    stepPull(scrolled, config, { type: "scroll", scrollTop: 1 });
    expect(drag(scrolled, 300)).toEqual([]);

    const disabled = createPullSession();
    stepPull(disabled, config, { type: "begin", x: 0, y: 100, touchmove: false });
    expect(drag(disabled, 300, { disabled: true })).toEqual([]);
  });

  it("contact 판정을 바꾸지 않고, loading 중에는 무시한다", () => {
    const session = createPullSession();
    stepPull(session, config, { type: "begin", x: 0, y: 0, touchmove: false });
    drag(session, 10);
    expect(drag(session, 200).some((effect) => effect.type === "intercept")).toBe(false);
    expect(session.contact.decision).toBe("pending");

    stepPull(session, config, { type: "end" });
    expect(session.state).toBe("loading");
    expect(drag(session, 300)).toEqual([]);
  });

  it("move와 같은 저항으로 limit 너머를 계산한다", () => {
    const session = createPullSession();
    const options = { displacementMultiplier: 1 };
    stepPull(session, config, { type: "begin", x: 0, y: 0, touchmove: false });
    drag(session, 10, options);
    drag(session, 210, options);
    expect(session.context.displacement).toBe(88 + pullRubberBand(112, 88));
    expect(session.state).toBe("ready");
  });
});

describe("표시", () => {
  it("Indicator는 content 위에 걸려 있다가 제자리에서 멈춘다", () => {
    expect(pullVisual(30, config)).toEqual({ content: 30, indicator: -58 });
    expect(pullVisual(120, config)).toEqual({ content: 120, indicator: 0 });

    expect(pullVisual(0, { threshold: 88, indicatorSize: 0 })).toEqual({
      content: 0,
      indicator: -88,
    });
  });

  it("복귀 보간은 CSS ease로 시작값에서 목표값까지 이동한다", () => {
    expect(pullReturnAt(100, 0, 0)).toBe(100);
    expect(pullReturnAt(100, 0, PULL_RETURN_DURATION / 2)).toBeCloseTo(19.76, 1);
    expect(pullReturnAt(100, 0, PULL_RETURN_DURATION)).toBeCloseTo(0);
    expect(pullReturnAt(100, 0, PULL_RETURN_DURATION * 2)).toBeCloseTo(0);
  });

  it("CSS ease는 중간에 선형보다 먼저 이동하며 양 끝을 정확히 맞춘다", () => {
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBeCloseTo(1);
    expect(ease(0.5)).toBeCloseTo(0.8024, 3);
  });
});

describe("pullIndicatorValue", () => {
  it("returns undefined while loading and scales displacementRatio to 0-100 otherwise", () => {
    expect(pullIndicatorValue("loading", 1)).toBeUndefined();
    expect(pullIndicatorValue("idle", 0)).toBe(0);
    expect(pullIndicatorValue("pulling", 0.5)).toBe(50);
    expect(pullIndicatorValue("ready", 1)).toBe(100);
  });
});
