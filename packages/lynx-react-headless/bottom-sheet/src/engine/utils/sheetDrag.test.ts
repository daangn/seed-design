import { describe, expect, it } from "@rstest/core";
import {
  clampSheetOffset,
  createSheetDrag,
  findNearestSheetSnap,
  nextSheetOffset,
  selectSheetReleaseTarget,
  sheetDragOffset,
  sheetRubberEffect,
  stepSheetDrag,
  type SheetDragConfig,
  type SheetDragInput,
  type SheetDragOwner,
} from "./sheetDrag";

const VERTICAL: [number, number][] = [
  [-134, -46],
  [46, 134],
];

/** A bottom sheet on an 800px viewport with snap points at 300px and 600px, open at 600px. */
const config: SheetDragConfig = {
  side: "bottom",
  claimedAngles: VERTICAL,
  disabled: false,
  snapOffsets: [300, 600],
  snapIndex: 1,
  sheetSize: 600,
  viewportSize: 800,
  rubberBand: true,
  enableDragToClose: true,
  dismissThreshold: 0.15,
  flingEnabled: true,
  flingDeceleration: 2000,
  flingMinVelocity: 200,
};

const start = (offset: number, y = 0): SheetDragInput => ({ type: "start", x: 0, y, offset });

const move = (y: number, owner: SheetDragOwner = "none", x = 0): SheetDragInput => ({
  type: "move",
  x,
  y,
  owner,
});

const end = (offset: number, velocity = 0, canceled = false): SheetDragInput => ({
  type: "end",
  offset,
  velocity,
  canceled,
});

function run(inputs: SheetDragInput[], options: Partial<SheetDragConfig> = {}) {
  const session = createSheetDrag();
  return inputs.map((input) => stepSheetDrag(session, { ...config, ...options }, input));
}

describe("드래그 시나리오", () => {
  it("천천히 끌어 중간 snap에 놓으면 slop을 넘은 뒤 위치를 따라가고 가까운 snap으로 간다", () => {
    expect(run([start(600), move(5), move(10), move(290), end(310, -50)])).toEqual([
      [],
      [],
      [{ type: "dragStart" }, { type: "offset", offset: 590 }],
      [{ type: "offset", offset: 310 }],
      [{ type: "snap", index: 0 }],
    ]);
  });

  it("빠르게 튕기면 투영 위치가 닫힘에 가까워 닫는다", () => {
    expect(run([start(300), move(10), move(60), end(240, -1500)], { snapIndex: 0 })).toEqual([
      [],
      [{ type: "dragStart" }, { type: "offset", offset: 290 }],
      [{ type: "offset", offset: 240 }],
      [{ type: "close" }],
    ]);
  });

  it("닫힘선 바로 위에서 놓으면 snap으로 돌아오고, 닫힘선에서 놓으면 닫는다", () => {
    // dismiss line = 300 - 0.15 * 800 = 180
    const inputs = (offset: number) => [start(300), move(10), move(300 - offset), end(offset)];
    expect(run(inputs(181), { snapIndex: 0 }).at(-1)).toEqual([{ type: "snap", index: 0 }]);
    expect(run(inputs(180), { snapIndex: 0 }).at(-1)).toEqual([{ type: "close" }]);
  });

  it("내용을 스크롤한 목록에서 시작한 제스처는 자식이 가져가 시트가 움직이지 않는다", () => {
    expect(run([start(600), move(20, "child"), move(200, "child"), end(600)])).toEqual([
      [],
      [],
      [],
      [],
    ]);
  });

  it("자식이 판정하는 동안 기다렸다가 시트로 정해지면 시작점부터 따라간다", () => {
    expect(run([start(600), move(20, "pending"), move(30, "sheet"), move(40, "sheet")])).toEqual([
      [],
      [],
      [{ type: "dragStart" }, { type: "offset", offset: 570 }],
      [{ type: "offset", offset: 560 }],
    ]);
  });

  it("handle만 잡고 끌어도 같은 위치와 snap을 계산한다", () => {
    expect(run([start(600, 400), move(450), move(650), end(350, 0)])).toEqual([
      [],
      [{ type: "dragStart" }, { type: "offset", offset: 550 }],
      [{ type: "offset", offset: 350 }],
      [{ type: "snap", index: 0 }],
    ]);
  });
});

describe("방향 판정", () => {
  it("claim하지 않는 방향으로 slop을 넘으면 끝날 때까지 거절한다", () => {
    expect(run([start(600), move(0, "none", 20), move(100), end(600)])).toEqual([[], [], [], []]);
  });

  it("거절한 contact가 끝나면 다음 contact는 다시 판정한다", () => {
    const session = createSheetDrag();
    const step = (input: SheetDragInput) => stepSheetDrag(session, config, input);
    step(start(600));
    step(move(0, "none", 20));
    expect(session.decision).toBe("rejected");
    step(end(600));
    step(start(600));
    expect(step(move(20))).toEqual([{ type: "dragStart" }, { type: "offset", offset: 580 }]);
  });

  it("시작 범위가 끝보다 크면 ±180을 넘어 이어진 범위로 본다", () => {
    const horizontal: [number, number][] = [
      [-45, 45],
      [135, -135],
    ];

    const inputs = (x: number) => [start(300), { type: "move", x, y: 0, owner: "none" } as const];
    const left = run(inputs(-20), { side: "left", claimedAngles: horizontal, snapIndex: 0 });
    expect(left[1]).toEqual([{ type: "dragStart" }, { type: "offset", offset: 280 }]);
  });

  it("disabled이거나 snap이 없으면 수락해도 effect가 없다", () => {
    const inputs = [start(600), move(20), move(40), end(560)];
    expect(run(inputs, { disabled: true })).toEqual([[], [], [], []]);
    expect(run(inputs, { snapOffsets: [] })).toEqual([[], [], [], []]);
  });
});

describe("놓기", () => {
  it("resolveRelease가 결정하면 그 결정을 따르고, 시작 index·변화·취소 여부를 넘긴다", () => {
    const releases: unknown[] = [];

    const effects = run([start(600), move(10), move(100), end(500, -300, true)], {
      resolveRelease: (release) => {
        releases.push(release);
        return { snap: 1 };
      },
    });

    expect(effects.at(-1)).toEqual([{ type: "snap", index: 1 }]);

    expect(releases).toEqual([
      { index: 1, offset: 500, delta: -100, velocity: -300, canceled: true },
    ]);

    const close = run([start(600), move(10), end(590)], {
      resolveRelease: () => ({ close: true }),
    });

    expect(close.at(-1)).toEqual([{ type: "close" }]);
  });

  it("resolveRelease가 undefined를 돌려주면 기본 판정을 쓴다", () => {
    const effects = run([start(600), move(10), end(590)], { resolveRelease: () => undefined });
    expect(effects.at(-1)).toEqual([{ type: "snap", index: 1 }]);
  });

  it("같은 위치가 된 snap 중 하나를 고르면 드래그를 시작한 index를 유지한다", () => {
    const tie = { snapOffsets: [400, 400], snapIndex: 1, sheetSize: 400 };
    expect(run([start(400), move(10), end(390)], tie).at(-1)).toEqual([{ type: "snap", index: 1 }]);
  });

  it("드래그로 닫을 수 없으면 닫힘선 아래에서도 snap하고 fling 후보에 닫힘을 넣지 않는다", () => {
    const options = { enableDragToClose: false, snapIndex: 0 };

    expect(
      selectSheetReleaseTarget({ ...config, ...options }, { index: 0, offset: 100, velocity: 0 }),
    ).toEqual({ type: "snap", index: 0 });

    expect(
      selectSheetReleaseTarget(
        { ...config, ...options },
        { index: 0, offset: 250, velocity: -3000 },
      ),
    ).toEqual({ type: "snap", index: 0 });
  });

  it("fling 최소 속도보다 느리면 놓은 위치에서 가장 가까운 snap으로 간다", () => {
    const release = (velocity: number) =>
      selectSheetReleaseTarget(config, { index: 0, offset: 445, velocity });

    expect(release(199)).toEqual({ type: "snap", index: 0 });
    expect(release(200)).toEqual({ type: "snap", index: 1 });

    expect(
      selectSheetReleaseTarget(
        { ...config, flingEnabled: false },
        {
          index: 0,
          offset: 420,
          velocity: 5000,
        },
      ),
    ).toEqual({ type: "snap", index: 0 });
  });

  it("끝나지 않은 드래그는 새 touchstart 뒤 다음 끝에서 놓는다", () => {
    expect(run([start(600), move(10), start(590), end(590)]).at(-1)).toEqual([
      { type: "snap", index: 1 },
    ]);
  });
});

describe("위치", () => {
  it("가장 높은 snap 위로는 rubber band로 저항하고, 끌 수 없으면 멈춘다", () => {
    // max = min(80, 800 - 600) = 80, coeff 0.5: 80 * (1 - 1 / (100 * 0.5 / 80 + 1))
    expect(sheetDragOffset(config, 600, -100)).toBeCloseTo(630.769, 3);
    expect(sheetDragOffset({ ...config, rubberBand: false }, 600, -100)).toBe(600);
    expect(sheetDragOffset({ ...config, rubberBand: { coeff: 1, max: 40 } }, 600, -40)).toBe(620);
    expect(sheetDragOffset({ ...config, rubberBand: 0 }, 600, -100)).toBe(600);
  });

  it("드래그로 닫을 수 없으면 가장 낮은 snap 아래도 저항한다", () => {
    expect(sheetDragOffset(config, 300, 100)).toBe(200);

    expect(sheetDragOffset({ ...config, enableDragToClose: false }, 300, 100)).toBeCloseTo(
      269.231,
      3,
    );
  });

  it("측정 전 fit 지점(-1)은 범위에서 뺀다", () => {
    expect(
      sheetDragOffset({ ...config, snapOffsets: [-1, 300], sheetSize: 0 }, 300, -10),
    ).toBeCloseTo(304.706, 3);
  });

  it("side에 맞는 부호로 변위를 적용한다", () => {
    expect(nextSheetOffset("top", 120, 30)).toBe(150);
    expect(nextSheetOffset("left", 120, 30)).toBe(150);
    expect(nextSheetOffset("right", 120, 30)).toBe(90);
    expect(nextSheetOffset("bottom", 120, 30)).toBe(90);
  });
});

describe("계산 함수", () => {
  it("sheetRubberEffect는 max에 점근하고 부호를 유지한다", () => {
    expect(sheetRubberEffect(0, 80)).toBe(0);
    expect(sheetRubberEffect(10, 0)).toBe(0);
    expect(sheetRubberEffect(80, 80, 1)).toBe(40);
    expect(sheetRubberEffect(-80, 80, 1)).toBe(-40);
    expect(sheetRubberEffect(80, 80)).toBeCloseTo(18.462, 3);
  });

  it("clampSheetOffset은 측정 전에는 아래만, 측정 뒤에는 양쪽을 막는다", () => {
    expect(clampSheetOffset(-10, 0)).toBe(0);
    expect(clampSheetOffset(900, 0)).toBe(900);
    expect(clampSheetOffset(900, 600)).toBe(600);
    expect(clampSheetOffset(-10, 600)).toBe(0);
  });

  it("findNearestSheetSnap은 clamp한 snap 중 처음으로 가장 가까운 것을 고른다", () => {
    expect(findNearestSheetSnap(100, [], 600)).toEqual({ index: 0, value: 0 });
    expect(findNearestSheetSnap(440, [300, 600], 600)).toEqual({ index: 0, value: 300 });
    expect(findNearestSheetSnap(450, [300, 600], 600)).toEqual({ index: 0, value: 300 });
    expect(findNearestSheetSnap(500, [300, 900], 600)).toEqual({ index: 1, value: 600 });
  });
});
