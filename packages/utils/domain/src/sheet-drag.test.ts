import { describe, expect, it } from "bun:test";
import {
  clampSheetOffset,
  createSheetDrag,
  stepSheetDrag,
  type SheetDragConfig,
  type SheetDragEffect,
  type SheetDragInput,
  type SheetDragOwner,
  type SheetDragPointer,
  type SheetDragRelease,
  type SheetDragSide,
} from "./sheet-drag";

/** A bottom sheet in single snap mode, fully open at 400px on an 800px viewport. */
const single: SheetDragConfig = {
  side: "bottom",
  disabled: false,
  snapOffsets: [400],
  snapIndex: 0,
  sheetSize: 400,
  viewportSize: 800,
  closable: true,
  closeThreshold: 0.25,
  sequential: false,
  scrollLockTimeout: 100,
  openedAt: null,
};

/** A full height bottom sheet with snap points at 200, 400 and 600px, at 400px. */
const snap: SheetDragConfig = {
  ...single,
  snapOffsets: [200, 400, 600],
  snapIndex: 1,
  sheetSize: 800,
};

const start = (
  offset: number,
  options: { time?: number; drawn?: number; pointer?: SheetDragPointer; handle?: boolean } = {},
): SheetDragInput => ({
  type: "start",
  x: 0,
  y: 0,
  time: options.time ?? 0,
  offset,
  drawnOffset: options.drawn ?? offset,
  pointer: options.pointer ?? "touch",
  handle: options.handle ?? false,
});

const move = (
  time: number,
  { x = 0, y = 0, owner = "none" }: { x?: number; y?: number; owner?: SheetDragOwner },
): SheetDragInput => ({ type: "move", x, y, time, owner });

const end = (time: number, canceled = false): SheetDragInput => ({ type: "end", time, canceled });

const accepted = (offset: number): SheetDragEffect[] => [
  { type: "dragStart" },
  { type: "offset", offset },
];

function run(config: SheetDragConfig, inputs: SheetDragInput[]) {
  const session = createSheetDrag();
  return inputs.map((input) => stepSheetDrag(session, config, input));
}

/** Effects of releasing a bottom sheet dragged `y` px down from `offset` in `time` ms. */
function release(config: SheetDragConfig, offset: number, y: number, time: number) {
  const effects = run(config, [start(offset), move(time, { y }), end(time)]);
  return effects[effects.length - 1];
}

const close: SheetDragEffect[] = [{ type: "close" }];
const snapTo = (index: number): SheetDragEffect[] => [{ type: "snap", index }];

describe("방향 판정", () => {
  it("세로 시트는 닫히는 쪽 slop 안에서 세로 변위가 가로 이상일 때 통과한다", () => {
    expect(run(single, [start(400), move(100, { y: 5, x: 6 }), move(200, { y: 6, x: 6 })])).toEqual(
      [[], [], accepted(394)],
    );
  });

  it("가로 시트는 닫히는 쪽 slop 안에서 가로 변위가 세로보다 클 때만 통과한다", () => {
    const right = { ...single, side: "right" } as const;

    expect(run(right, [start(400), move(100, { x: 5, y: 5 }), move(200, { x: 6, y: 5 })])).toEqual([
      [],
      [],
      accepted(394),
    ]);
  });

  it("touch는 주축 10px까지 각도를 보고, 11px부터는 각도 없이 통과한다", () => {
    expect(run(single, [start(400), move(100, { y: 10, x: 11 }), move(200, { y: 60 })])).toEqual([
      [],
      [],
      [],
    ]);

    expect(run(single, [start(400), move(100, { y: 11, x: 30 })])).toEqual([[], accepted(389)]);
  });

  it("slop 안에서 교차축 변위가 slop과 같으면 거절하지 않고 다음 move에서 다시 판정한다", () => {
    expect(
      run(single, [start(400), move(100, { y: 5, x: 10 }), move(200, { y: 6, x: 6 })]),
    ).toEqual([[], [], accepted(394)]);
  });

  it("mouse는 slop이 2px이고, slop 안에서 거절된 move는 다음 move에서 다시 판정한다", () => {
    const inputs = (pointer: SheetDragPointer) => [
      start(400, { pointer }),
      move(100, { y: 3, x: 4 }),
      move(200, { y: 4, x: 4 }),
    ];

    expect(run(single, inputs("mouse"))).toEqual([
      [],
      accepted(397),
      [{ type: "offset", offset: 396 }],
    ]);

    expect(run(single, inputs("touch"))).toEqual([[], [], accepted(396)]);

    expect(
      run(single, [
        start(400, { pointer: "mouse" }),
        move(100, { y: 2, x: 3 }),
        move(200, { y: 4 }),
      ]),
    ).toEqual([[], [], []]);
  });

  it("열리는 쪽으로 움직이면 각도 없이 통과하고, contact가 끝날 때까지 통과로 남는다", () => {
    const right = { ...single, side: "right" } as const;

    expect(
      run(right, [start(400), move(100, { x: -1, y: 8 }), move(200, { x: 3, y: 30 })]),
    ).toEqual([[], accepted(400), [{ type: "offset", offset: 397 }]]);
  });

  it("거절된 채 slop을 넘으면 contact가 끝날 때까지 무시하고, 다음 contact는 다시 판정한다", () => {
    const session = createSheetDrag();
    const step = (input: SheetDragInput) => stepSheetDrag(session, single, input);

    step(start(400));
    expect(step(move(100, { y: 3, x: 15 }))).toEqual([]);
    expect(session.decision).toBe("rejected");
    expect(step(move(200, { y: 60 }))).toEqual([]);
    expect(step(end(300))).toEqual([]);

    step(start(400, { time: 400 }));
    expect(step(move(500, { y: 20 }))).toEqual(accepted(380));
  });

  it("handle contact는 방향 판정을 건너뛴다", () => {
    expect(run(single, [start(400, { handle: true }), move(100, { y: 3, x: 15 })])).toEqual([
      [],
      accepted(397),
    ]);
  });
});

describe("드래그할 수 없는 경우", () => {
  const inputs = [start(400), move(100, { y: 20 }), end(200)];

  it("disabled이거나 측정된 snap이 없으면 effect가 없다", () => {
    expect(run({ ...single, disabled: true }, inputs)).toEqual([[], [], []]);
    expect(run({ ...single, snapOffsets: [] }, inputs)).toEqual([[], [], []]);
    expect(run({ ...single, snapOffsets: [-1] }, inputs)).toEqual([[], [], []]);
  });

  it("단일 snap 모드에서 닫을 수 없으면 끌리지 않고, snap 모드에서는 끌린다", () => {
    expect(run({ ...single, closable: false }, inputs)).toEqual([[], [], []]);
    expect(run({ ...snap, closable: false }, inputs)[1]).toEqual(accepted(380));
  });
});

describe("허용 판정", () => {
  it("owner가 block이면 가로 시트와 밀린 시트도 막고, 막힌 시각을 기록하지 않는다", () => {
    const block = move(100, { x: 20, y: 20, owner: "block" });
    expect(run({ ...single, side: "right" }, [start(400), block])).toEqual([[], []]);
    expect(run(snap, [start(400), block])).toEqual([[], []]);
    expect(run(single, [start(400), block, move(110, { y: 30 })])).toEqual([[], [], accepted(370)]);
  });

  it("세로 시트는 openedAt부터 500ms 동안 막고, 밀린 시트도 예외가 아니다", () => {
    const inputs = [start(400, { time: 1400 }), move(1499, { y: 20 }), move(1500, { y: 30 })];
    expect(run({ ...single, openedAt: 1000 }, inputs)).toEqual([[], [], accepted(370)]);
    expect(run({ ...snap, openedAt: 1000 }, inputs)).toEqual([[], [], accepted(370)]);
  });

  it("밀린 시트는 판정 중인 자식, 자식 owner, 열리는 쪽, scroll lock보다 우선한다", () => {
    expect(run(snap, [start(400), move(100, { y: 20, owner: "pending" })])[1]).toEqual(
      accepted(380),
    );

    expect(run(snap, [start(400), move(100, { y: 20, owner: "child" })])[1]).toEqual(accepted(380));
    expect(run(snap, [start(400), move(100, { y: -20 })])[1]).toEqual(accepted(420));

    const session = createSheetDrag();
    stepSheetDrag(session, single, start(400));
    stepSheetDrag(session, single, move(50, { y: 20, owner: "child" }));
    stepSheetDrag(session, single, end(60));
    stepSheetDrag(session, snap, start(400, { time: 70 }));
    expect(stepSheetDrag(session, snap, move(80, { y: 20 }))).toEqual(accepted(380));
  });

  it("밀림은 그려진 위치로 보고, 위치는 driver가 준 시작 위치에서 잰다", () => {
    const inputs = (drawn: number) => [
      start(400, { drawn }),
      move(100, { y: -30, owner: "pending" }),
    ];

    expect(run(single, inputs(400))[1]).toEqual([]);

    const [, effects] = run(single, inputs(380));
    expect(effects[0]).toEqual({ type: "dragStart" });
    expect(effects[1]).toEqual({ type: "offset", offset: expect.closeTo(411.47, 2) });
  });

  it("판정 중인 자식은 막지만 막힌 시각을 기록하지 않는다", () => {
    const inputs = [start(400), move(100, { y: 20, owner: "pending" }), move(110, { y: 30 })];
    expect(run(single, inputs)).toEqual([[], [], accepted(370)]);
  });

  it("멈춘 시트를 열리는 쪽으로 끌면 막고, 100ms 안의 시도는 막으면서 막힌 시각을 갱신한다", () => {
    expect(
      run(single, [
        start(400),
        move(100, { y: -20 }),
        move(199, { y: 20 }),
        move(298, { y: 30 }),
        move(398, { y: 40 }),
      ]),
    ).toEqual([[], [], [], [], accepted(360)]);
  });

  it("자식이 가진 제스처는 막고 막힌 시각을 기록하며, owner가 sheet면 통과한다", () => {
    expect(
      run(single, [
        start(400),
        move(100, { y: 20, owner: "child" }),
        move(199, { y: 30 }),
        move(299, { y: 40 }),
      ]),
    ).toEqual([[], [], [], accepted(360)]);

    expect(run(single, [start(400), move(100, { y: 20, owner: "sheet" })])[1]).toEqual(
      accepted(380),
    );
  });

  it("막힌 시각은 contact가 바뀌어도 남는다", () => {
    const session = createSheetDrag();
    const step = (input: SheetDragInput) => stepSheetDrag(session, single, input);

    step(start(400));
    step(move(50, { y: 20, owner: "child" }));
    expect(step(end(60))).toEqual([]);

    step(start(400, { time: 100 }));
    expect(step(move(149, { y: 20 }))).toEqual([]);
    expect(session.preventedAt).toBe(149);
    expect(step(move(249, { y: 30 }))).toEqual(accepted(370));
  });

  it("scroll lock은 완전히 열린 위치에 그려진 시트에만 적용한다", () => {
    const session = createSheetDrag();
    const step = (input: SheetDragInput) => stepSheetDrag(session, single, input);

    step(start(400));
    step(move(50, { y: 20, owner: "child" }));
    step(end(60));

    step(start(400, { time: 100, drawn: 405 }));
    expect(step(move(120, { y: 20 }))).toEqual(accepted(380));
  });

  it("측정한 크기와 1px 안으로 다른 위치는 완전히 열린 위치로 보고, 1px을 넘게 낮으면 밀린 시트다", () => {
    // 90% of an 844px viewport is 759.6px, and a 3x screen lays a view of that size out at 759.667px.
    const highest = (90 / 100) * 844;

    const rounded: SheetDragConfig = {
      ...snap,
      snapOffsets: [(45 / 100) * 844, highest],
      sheetSize: 2279 / 3,
    };

    const session = createSheetDrag();
    const step = (input: SheetDragInput) => stepSheetDrag(session, rounded, input);

    step(start(highest));
    expect(step(move(50, { y: 20, owner: "child" }))).toEqual([]);
    step(end(60));

    step(start(highest, { time: 100 }));
    expect(step(move(149, { y: 20 }))).toEqual([]);

    const displaced = { ...rounded, sheetSize: highest + 1.1 };

    expect(run(displaced, [start(highest), move(100, { y: 20, owner: "child" })])[1]).toEqual(
      accepted(highest - 20),
    );
  });

  it("가로 시트는 open lock, scroll lock, 판정 중인 자식, 자식 owner, 열리는 쪽을 보지 않는다", () => {
    const right = { ...single, side: "right", openedAt: 0 } as const;

    const session = createSheetDrag();
    session.preventedAt = 0;
    stepSheetDrag(session, right, start(400));
    expect(stepSheetDrag(session, right, move(10, { x: 20 }))).toEqual(accepted(380));

    expect(run(right, [start(400), move(10, { x: 20, owner: "pending" })])[1]).toEqual(
      accepted(380),
    );

    const [, effects] = run(right, [start(400), move(10, { x: -20, owner: "child" })]);
    expect(effects[0]).toEqual({ type: "dragStart" });
    expect(effects[1]).toEqual({ type: "offset", offset: expect.closeTo(408.356, 3) });
  });
});

describe("끄는 동안의 위치", () => {
  it("단일 snap 모드에서 닫히는 쪽은 선형이고 0 아래로 가지 않는다", () => {
    expect(run(single, [start(400), move(100, { y: 100 }), move(200, { y: 500 })])).toEqual([
      [],
      accepted(300),
      [{ type: "offset", offset: 0 }],
    ]);
  });

  it("단일 snap 모드에서 열리는 쪽은 8·(ln(d+1)−2)만큼, 0보다 작으면 움직이지 않는다", () => {
    const effects = run(single, [
      start(400),
      move(100, { y: 20 }),
      move(200, { y: -3 }),
      move(300, { y: -20 }),
      move(400, { y: -100 }),
    ]);

    const offsets = effects.slice(2).map((effect) => (effect[0] as { offset: number }).offset);
    expect(offsets[0]).toBe(400);
    expect(offsets[1]).toBeCloseTo(408.356, 3);
    expect(offsets[2]).toBeCloseTo(420.921, 3);
  });

  it.each<[SheetDragSide, "x" | "y", number]>([
    ["bottom", "y", 1],
    ["top", "y", -1],
    ["right", "x", 1],
    ["left", "x", -1],
  ])("%s 시트는 같은 규칙을 화면 가장자리 쪽 부호로 적용한다", (side, axis, closing) => {
    const towards = (distance: number) => ({ [axis]: closing * distance });

    const [, first, second] = run({ ...single, side }, [
      start(400),
      move(100, towards(30)),
      move(200, towards(-20)),
    ]);

    expect(first).toEqual(accepted(370));
    expect((second[0] as { offset: number }).offset).toBeCloseTo(408.356, 3);
  });

  it("snap 모드는 저항 없이 가장 높은 snap에서 멈추고, 닫을 수 있으면 0까지 간다", () => {
    const top = { ...snap, snapIndex: 2 };

    expect(
      run(top, [start(600), move(100, { y: -100 }), move(200, { y: -300 }), move(300, { y: 50 })]),
    ).toEqual([
      [],
      accepted(600),
      [{ type: "offset", offset: 600 }],
      [{ type: "offset", offset: 550 }],
    ]);

    expect(run({ ...snap, snapIndex: 0 }, [start(200), move(100, { y: 300 })])[1]).toEqual(
      accepted(0),
    );
  });

  it("snap 모드에서 닫을 수 없으면 어느 index에서든 가장 낮은 snap에서 멈춘다", () => {
    const fixed = { ...snap, closable: false };

    expect(run({ ...fixed, snapIndex: 0 }, [start(200), move(100, { y: 50 })])[1]).toEqual(
      accepted(200),
    );

    expect(run(fixed, [start(400), move(100, { y: 300 })])[1]).toEqual(accepted(200));

    expect(run({ ...fixed, snapIndex: 2 }, [start(600), move(100, { y: 500 })])[1]).toEqual(
      accepted(200),
    );
  });

  it("측정 전 fit 지점(-1)은 위치 범위에서 뺀다", () => {
    const fit = { ...snap, snapOffsets: [-1, 300, 600], snapIndex: 2, closable: false };

    expect(run(fit, [start(600), move(100, { y: 500 }), move(200, { y: -100 })])).toEqual([
      [],
      accepted(300),
      [{ type: "offset", offset: 600 }],
    ]);
  });

  it("driver가 준 시작 위치에서 끈다", () => {
    expect(run(snap, [start(450), move(100, { y: 50 })])[1]).toEqual(accepted(400));
    expect(run(single, [start(350), move(100, { y: 50 })])[1]).toEqual(accepted(300));
  });
});

describe("속도", () => {
  function releaseInfo(config: SheetDragConfig, inputs: SheetDragInput[]) {
    const releases: SheetDragRelease[] = [];
    const effects = run({ ...config, resolveRelease: (info) => void releases.push(info) }, inputs);
    return { effects: effects[effects.length - 1], release: releases[0] };
  }

  it("contact 시작부터 놓을 때까지의 평균 px/s이고, 누르고 기다린 시간도 들어간다", () => {
    const { release } = releaseInfo(snap, [
      start(400),
      move(400, { y: 50 }),
      move(450, { y: 100 }),
      end(500),
    ]);

    expect(release).toEqual({
      index: 1,
      offset: 300,
      delta: -100,
      velocity: -200,
      canceled: false,
    });
  });

  it("시간이 흐르지 않았거나 거꾸로 흐르면 속도는 0이다", () => {
    const at = (time: number) =>
      releaseInfo(single, [start(400, { time: 100 }), move(100, { y: 50 }), end(time)]);

    expect(at(100).release.velocity).toBe(0);
    expect(at(100).effects).toEqual(snapTo(0));
    expect(at(50).release.velocity).toBe(0);
  });
});

describe("놓기: 단일 snap 모드", () => {
  it("열리는 쪽으로 놓으면 빨라도 snap으로 되돌린다", () => {
    const effects = run(single, [start(400), move(10, { y: 20 }), move(20, { y: -30 }), end(20)]);
    expect(effects[3]).toEqual(snapTo(0));
  });

  it("400 px/s를 넘으면 닫고, 400 px/s이면 거리로 판정한다", () => {
    expect(release(single, 400, 50, 124)).toEqual(close);
    expect(release(single, 400, 50, 125)).toEqual(snapTo(0));
  });

  it("천천히 놓으면 closeThreshold × snap 위치 이상 끌었을 때 닫는다", () => {
    expect(release(single, 400, 99, 10_000)).toEqual(snapTo(0));
    expect(release(single, 400, 100, 10_000)).toEqual(close);
  });

  it("닫힘 거리는 viewport 크기를 넘지 않는다", () => {
    const short = { ...single, viewportSize: 300 };
    expect(release(short, 400, 74, 10_000)).toEqual(snapTo(0));
    expect(release(short, 400, 75, 10_000)).toEqual(close);
  });

  it("시작 위치로 돌아오거나 저항 구간 안에서 놓아도 snap으로 되돌린다", () => {
    const back = (y: number) =>
      run(single, [start(400), move(10, { y: 20 }), move(20, { y }), end(10_000)])[3];

    expect(back(0)).toEqual(snapTo(0));
    expect(back(-3)).toEqual(snapTo(0));
  });
});

describe("놓기: snap 모드", () => {
  const top = { ...snap, snapIndex: 2 };
  const bottom = { ...snap, snapIndex: 0 };

  it("2000 px/s를 넘게 닫히는 쪽으로 놓으면 닫고, 닫을 수 없으면 첫 snap으로 간다", () => {
    expect(release(snap, 400, 100, 49)).toEqual(close);
    expect(release({ ...snap, closable: false }, 400, 100, 49)).toEqual(snapTo(0));
  });

  it("2000 px/s를 넘게 열리는 쪽으로 놓으면 마지막 snap으로 간다", () => {
    expect(release(snap, 400, -100, 49)).toEqual(snapTo(2));
  });

  it("2000 px/s이면 건너뛰지 않고 한 칸 간다", () => {
    expect(release(snap, 400, 100, 50)).toEqual(snapTo(0));
  });

  it("sequential이면 2000 px/s를 넘어도 한 칸만 간다", () => {
    const sequential = { ...top, sequential: true };
    expect(release(sequential, 600, 100, 10)).toEqual(snapTo(1));
    expect(release({ ...sequential, snapIndex: 0 }, 200, -100, 10)).toEqual(snapTo(1));
  });

  it("400 px/s를 넘으면 한 칸 가고, 400 px/s이면 가장 가까운 snap으로 간다", () => {
    expect(release(snap, 400, 60, 149)).toEqual(snapTo(0));
    expect(release(snap, 400, 60, 150)).toEqual(snapTo(1));
    expect(release(snap, 400, -60, 149)).toEqual(snapTo(2));
  });

  it("한 칸 이동은 끈 거리가 viewport × 0.4 미만일 때만이다", () => {
    expect(release(top, 600, 319, 500)).toEqual(snapTo(1));
    expect(release(top, 600, 320, 500)).toEqual(snapTo(0));
  });

  it("마지막 snap에서 열리는 쪽으로 한 칸 속도로 놓으면 마지막 snap에 머문다", () => {
    expect(release(top, 600, -50, 100)).toEqual(snapTo(2));
  });

  it("첫 snap에서 닫히는 쪽으로 한 칸 속도로 놓으면 닫고, 닫을 수 없으면 첫 snap에 머문다", () => {
    expect(release(bottom, 200, 50, 100)).toEqual(close);
    expect(release({ ...bottom, closable: false }, 200, 50, 100)).toEqual(snapTo(0));
  });

  it("천천히 놓으면 손가락 위치에서 가장 가까운 snap으로 가고 닫지 않는다", () => {
    expect(release(bottom, 200, 190, 10_000)).toEqual(snapTo(0));
    expect(release(snap, 400, 140, 10_000)).toEqual(snapTo(0));
    expect(release(snap, 400, -140, 10_000)).toEqual(snapTo(2));
  });

  it("거리가 같으면 앞 index를 고르고, 위치가 같은 snap끼리는 시작 index를 유지한다", () => {
    expect(release(snap, 400, 100, 10_000)).toEqual(snapTo(0));

    const same = { ...snap, snapOffsets: [200, 400, 400], snapIndex: 2 };
    expect(release(same, 400, 10, 10_000)).toEqual(snapTo(2));
  });

  it("측정 전 fit 지점(-1)은 가장 가까운 snap 후보에서 뺀다", () => {
    const fit = { ...top, snapOffsets: [-1, 300, 600] };
    expect(release(fit, 600, 590, 10_000)).toEqual(snapTo(1));
  });

  it("측정 전 fit 지점(-1)은 한 칸 이동과 건너뛰기 대상에서도 뺀다", () => {
    const fit = { ...snap, snapOffsets: [-1, 300, 600], closable: false };
    expect(release(fit, 300, 50, 100)).toEqual(snapTo(1));
    expect(release({ ...fit, snapIndex: 2 }, 600, 200, 50)).toEqual(snapTo(1));

    const unmeasuredTop = { ...snap, snapOffsets: [300, -1], snapIndex: 0 };
    expect(release(unmeasuredTop, 300, -200, 50)).toEqual(snapTo(0));
  });

  it("snap 순서가 위치 순서가 아니어도 한 칸 이동과 건너뛰기는 위치로 고른다", () => {
    // ['fit', '80%'] with content taller than 80% of the viewport.
    const unordered = { ...snap, snapOffsets: [700, 640], snapIndex: 1, sheetSize: 700 };

    expect(release(unordered, 640, 50, 100)).toEqual(close);
    expect(release(unordered, 640, -50, 100)).toEqual(snapTo(0));
    expect(release(unordered, 640, -200, 50)).toEqual(snapTo(0));
    expect(release({ ...unordered, snapIndex: 0 }, 700, 50, 100)).toEqual(snapTo(1));

    expect(release({ ...unordered, snapIndex: 0, closable: false }, 700, 200, 50)).toEqual(
      snapTo(1),
    );
  });

  it("한 칸 이동은 같은 위치의 snap을 건너뛴다", () => {
    const same = { ...snap, snapOffsets: [320, 320], snapIndex: 1, sheetSize: 320 };

    expect(release(same, 320, 30, 50)).toEqual(close);
    expect(release({ ...same, closable: false }, 320, 30, 50)).toEqual(snapTo(1));
    expect(release({ ...same, sheetSize: 800 }, 320, -30, 50)).toEqual(snapTo(1));
  });
});

describe("resolveRelease", () => {
  const top = { ...snap, snapIndex: 2 };

  const inputs = (canceled = false) => [
    start(600),
    move(100, { y: -100 }),
    move(200, { y: 100 }),
    end(250, canceled),
  ];

  it("기본 판정보다 먼저 부르고, 결정을 돌려주면 그대로 따른다", () => {
    const releases: SheetDragRelease[] = [];

    const effects = run(
      {
        ...top,
        resolveRelease: (info) => {
          releases.push(info);
          return { snap: 0 };
        },
      },
      inputs(),
    );

    expect(effects[3]).toEqual(snapTo(0));

    expect(releases).toEqual([
      { index: 2, offset: 500, delta: -100, velocity: -400, canceled: false },
    ]);

    expect(run({ ...top, resolveRelease: () => ({ close: true }) }, inputs())[3]).toEqual(close);
  });

  it("undefined를 돌려주면 기본 판정을 쓴다", () => {
    expect(run({ ...top, resolveRelease: () => undefined }, inputs())[3]).toEqual(snapTo(1));
  });

  it("취소된 contact도 같은 판정을 쓰고 취소 여부를 넘긴다", () => {
    const releases: SheetDragRelease[] = [];
    const resolveRelease = (info: SheetDragRelease) => void releases.push(info);
    expect(run({ ...top, resolveRelease }, inputs(true))[3]).toEqual(snapTo(1));
    expect(releases[0].canceled).toBe(true);
  });

  it("받아들여진 적 없는 contact에는 부르지 않는다", () => {
    const releases: SheetDragRelease[] = [];
    const resolveRelease = (info: SheetDragRelease) => void releases.push(info);
    const config = { ...single, resolveRelease };

    expect(run(config, [start(400), end(10)])).toEqual([[], []]);
    expect(run(config, [start(400), move(10, { y: 3, x: 15 }), end(20)])[2]).toEqual([]);
    expect(run(config, [start(400), move(10, { y: 20, owner: "child" }), end(20)])[2]).toEqual([]);
    expect(releases).toEqual([]);
  });
});

describe("contact 수명", () => {
  it("끝나지 않은 드래그는 새 start 뒤 다음 끝에서 놓는다", () => {
    const effects = run(single, [
      start(400),
      move(10, { y: 20 }),
      start(380, { time: 20 }),
      end(30),
    ]);

    expect(effects[3]).toEqual(snapTo(0));
  });
});

describe("계산 함수", () => {
  it("clampSheetOffset은 측정 전에는 아래만, 측정 뒤에는 양쪽을 막는다", () => {
    expect(clampSheetOffset(-10, 0)).toBe(0);
    expect(clampSheetOffset(900, 0)).toBe(900);
    expect(clampSheetOffset(900, 600)).toBe(600);
    expect(clampSheetOffset(-10, 600)).toBe(0);
  });
});
