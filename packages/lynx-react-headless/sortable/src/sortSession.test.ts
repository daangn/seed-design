import { describe, expect, it } from "@rstest/core";
import {
  createSortSession,
  sortOffsets,
  sortTargetIndex,
  stepSort,
  type SortConfig,
  type SortEffect,
  type SortRect,
  type SortSession,
} from "./sortSession";

const config: SortConfig = { edgeOffset: 24 };
const boundary: SortRect = { left: 0, top: 0, width: 400, height: 80 };

/** Items laid out left to right with an 8px gap. */
function row(...widths: number[]): SortRect[] {
  let left = 0;

  return widths.map((width) => {
    const rect = { left, top: 0, width, height: 80 };
    left += width + 8;
    return rect;
  });
}

/** Five 80px items whose centers sit at 40, 128, 216, 304 and 392. */
const FIVE = row(80, 80, 80, 80, 80);

function dragging(rects: SortRect[], index: number, x: number) {
  const session = createSortSession();
  stepSort(session, config, { type: "start", index, x });
  stepSort(session, config, { type: "layout", rects, boundary });
  return session;
}

function move(session: SortSession, x: number) {
  return stepSort(session, config, { type: "move", x });
}

function shift(effects: SortEffect[]) {
  const effect = effects.find((item) => item.type === "shift");
  return effect?.type === "shift" ? effect.offsets : null;
}

describe("목표 index", () => {
  it("끄는 항목의 중심이 지나간 가장 먼 이웃의 index를 돌려준다", () => {
    expect(sortTargetIndex({ rects: FIVE, from: 0, offset: 87 })).toBe(0);
    expect(sortTargetIndex({ rects: FIVE, from: 0, offset: 89 })).toBe(1);
    expect(sortTargetIndex({ rects: FIVE, from: 0, offset: 270 })).toBe(3);
    expect(sortTargetIndex({ rects: FIVE, from: 4, offset: -89 })).toBe(3);
  });

  it("중심이 이웃의 중심과 같으면 지나가지 않은 것으로 본다", () => {
    expect(sortTargetIndex({ rects: FIVE, from: 0, offset: 88 })).toBe(0);
  });

  it("목록 밖으로 끌면 끝 index에 머문다", () => {
    expect(sortTargetIndex({ rects: FIVE, from: 1, offset: 2000 })).toBe(4);
    expect(sortTargetIndex({ rects: FIVE, from: 3, offset: -2000 })).toBe(0);
  });

  it("항목이 하나면 시작 index를 돌려준다", () => {
    const rects = row(80);
    expect(sortTargetIndex({ rects, from: 0, offset: 500 })).toBe(0);
    expect(sortTargetIndex({ rects, from: 0, offset: -500 })).toBe(0);
  });

  it("크기가 다른 항목은 각자의 중심으로 판정한다", () => {
    // Centers: 20, 108, 206.
    const rects = row(40, 120, 60);
    expect(sortTargetIndex({ rects, from: 0, offset: 87 })).toBe(0);
    expect(sortTargetIndex({ rects, from: 0, offset: 89 })).toBe(1);
    expect(sortTargetIndex({ rects, from: 2, offset: -97 })).toBe(2);
    expect(sortTargetIndex({ rects, from: 2, offset: -99 })).toBe(1);
  });
});

describe("항목 offset", () => {
  it("뒤로 끌면 사이 항목을 앞 항목 자리로, 앞으로 끌면 뒤 항목 자리로 옮긴다", () => {
    expect(sortOffsets({ rects: FIVE, from: 1 }, 3)).toEqual([0, 0, -88, -88, 0]);
    expect(sortOffsets({ rects: FIVE, from: 3 }, 1)).toEqual([0, 88, 88, 0, 0]);
  });

  it("목표가 시작 index면 모두 0이다", () => {
    expect(sortOffsets({ rects: FIVE, from: 2 }, 2)).toEqual([0, 0, 0, 0, 0]);
  });

  it("크기가 다른 항목은 이웃의 왼쪽 끝까지 옮긴다", () => {
    const rects = row(40, 120, 60);
    expect(sortOffsets({ rects, from: 0 }, 1)).toEqual([0, -48, 0]);
    expect(sortOffsets({ rects, from: 2 }, 1)).toEqual([0, 128, 0]);
  });
});

describe("드래그 session", () => {
  it("배치 전 이동은 포인터만 기록하고, 배치되면 그 위치를 바로 반영한다", () => {
    const session = createSortSession();
    expect(stepSort(session, config, { type: "start", index: 0, x: 40 })).toEqual([]);
    expect(move(session, 140)).toEqual([]);
    expect(session.pointerX).toBe(140);

    expect(stepSort(session, config, { type: "layout", rects: FIVE, boundary })).toEqual([
      { type: "autoScroll", offset: 0 },
      { type: "drag", x: 100, y: 0 },
      { type: "shift", offsets: [0, -88, 0, 0, 0] },
    ]);
  });

  it("이웃 항목과 자리를 바꾸고 놓으면 drop을 알린다", () => {
    const session = dragging(FIVE, 0, 40);
    expect(shift(move(session, 140))).toEqual([0, -88, 0, 0, 0]);
    expect(stepSort(session, config, { type: "end" })).toEqual([{ type: "drop", from: 0, to: 1 }]);
    expect(session.dragging).toBe(false);
    expect(session.layout).toBeNull();
  });

  it("목표가 그대로인 이동은 끄는 항목만 옮긴다", () => {
    const session = dragging(FIVE, 0, 40);
    move(session, 140);

    expect(move(session, 150)).toEqual([
      { type: "autoScroll", offset: 0 },
      { type: "drag", x: 110, y: 0 },
    ]);
  });

  it("끝에서 끝으로 끌면 가장자리 자동 scroll을 켜고 사이 항목을 모두 옮긴다", () => {
    const forward = dragging(FIVE, 0, 40);

    expect(move(forward, 390)).toEqual([
      { type: "autoScroll", offset: 12 },
      { type: "drag", x: 350, y: 0 },
      { type: "shift", offsets: [0, -88, -88, -88, 0] },
    ]);

    expect(stepSort(forward, config, { type: "end" })).toEqual([{ type: "drop", from: 0, to: 3 }]);

    const backward = dragging(FIVE, 4, 392);

    expect(move(backward, 10)).toEqual([
      { type: "autoScroll", offset: -12 },
      { type: "drag", x: -30, y: 0 },
      { type: "shift", offsets: [88, 88, 88, 88, 0] },
    ]);
  });

  it("가장자리에 있어도 반대 방향으로 끌었으면 자동 scroll하지 않는다", () => {
    const right = dragging(FIVE, 4, 396);
    expect(move(right, 390)[0]).toEqual({ type: "autoScroll", offset: 0 });

    const left = dragging(FIVE, 0, 5);
    expect(move(left, 10)[0]).toEqual({ type: "autoScroll", offset: 0 });
  });

  it("drag 중 scroll한 거리를 이동 거리에 더한다", () => {
    const session = createSortSession();
    stepSort(session, config, { type: "scroll", scrollLeft: 30 });
    stepSort(session, config, { type: "start", index: 0, x: 390 });
    stepSort(session, config, { type: "layout", rects: FIVE, boundary });
    expect(session.scrollCompensation).toBe(0);

    stepSort(session, config, { type: "scroll", scrollLeft: 130 });
    expect(session.scrollCompensation).toBe(100);

    expect(move(session, 390)).toEqual([
      { type: "autoScroll", offset: 12 },
      { type: "drag", x: 0, y: 0 },
      { type: "shift", offsets: [0, -88, 0, 0, 0] },
    ]);
  });

  it("끌다가 원래 자리로 돌아오면 offset을 0으로 되돌리고, 놓으면 reset한다", () => {
    const session = dragging(FIVE, 1, 128);
    expect(shift(move(session, 230))).toEqual([0, 0, -88, 0, 0]);
    expect(shift(move(session, 130))).toEqual([0, 0, 0, 0, 0]);
    expect(stepSort(session, config, { type: "end" })).toEqual([{ type: "reset" }]);
  });

  it("취소는 목표와 관계없이 reset한다", () => {
    const session = dragging(FIVE, 0, 40);
    move(session, 400);
    expect(stepSort(session, config, { type: "cancel" })).toEqual([{ type: "reset" }]);
  });

  it("크기가 다른 항목 사이로 끌어도 각 항목의 중심과 왼쪽 끝으로 계산한다", () => {
    const session = dragging(row(40, 120, 60), 0, 20);

    expect(move(session, 110)).toEqual([
      { type: "autoScroll", offset: 0 },
      { type: "drag", x: 90, y: 0 },
      { type: "shift", offsets: [0, -48, 0] },
    ]);
  });

  it("항목이 하나면 목표가 바뀌지 않아 drop하지 않는다", () => {
    const session = dragging(row(80), 0, 40);

    expect(move(session, 600)).toEqual([
      { type: "autoScroll", offset: 12 },
      { type: "drag", x: 560, y: 0 },
    ]);

    expect(stepSort(session, config, { type: "end" })).toEqual([{ type: "reset" }]);
  });

  it("목록 밖으로 끌면 끝 index에 놓는다", () => {
    const session = dragging(FIVE, 2, 216);
    move(session, -300);
    expect(session.target).toBe(0);
    move(session, 900);
    expect(session.target).toBe(4);
    expect(stepSort(session, config, { type: "end" })).toEqual([{ type: "drop", from: 2, to: 4 }]);
  });

  it("drag 밖의 입력과 drag 중 다시 시작하는 입력은 무시한다", () => {
    const session = createSortSession();
    expect(move(session, 100)).toEqual([]);
    expect(stepSort(session, config, { type: "layout", rects: FIVE, boundary })).toEqual([]);
    expect(stepSort(session, config, { type: "end" })).toEqual([]);
    expect(stepSort(session, config, { type: "cancel" })).toEqual([]);

    stepSort(session, config, { type: "start", index: 0, x: 40 });
    stepSort(session, config, { type: "start", index: 3, x: 300 });
    expect(session.from).toBe(0);
    expect(session.startX).toBe(40);
  });
});
