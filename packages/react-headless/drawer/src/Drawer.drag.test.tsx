import { fireEvent, render } from "@testing-library/react";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  mock,
  setSystemTime,
  spyOn,
} from "bun:test";
import * as React from "react";
import {
  DrawerContent,
  DrawerHandle,
  DrawerRoot,
  DrawerTitle,
  type DrawerRootProps,
} from "./Drawer";
import type { DrawerDirection } from "./types";

const T0 = 1_000_000;
const SHEET_SIZE = 400;
const START = { x: 500, y: 400 };

// Sign of the pointer travel that closes the sheet, on the main axis of each side.
const SIDES: Record<DrawerDirection, { axis: "x" | "y"; close: 1 | -1 }> = {
  bottom: { axis: "y", close: 1 },
  top: { axis: "y", close: -1 },
  right: { axis: "x", close: 1 },
  left: { axis: "x", close: -1 },
};

function at(ms: number) {
  setSystemTime(new Date(T0 + ms));
}

function parseTransform(transform: string) {
  const translate = transform.match(/^translate3d\(([^,]+), ([^,]+), 0\)$/);

  if (translate) {
    return { x: Number.parseFloat(translate[1]!), y: Number.parseFloat(translate[2]!) };
  }

  const matrix = transform.match(/^matrix\(1, 0, 0, 1, ([^,]+), ([^,]+)\)$/);

  if (matrix) {
    return { x: Number.parseFloat(matrix[1]!), y: Number.parseFloat(matrix[2]!) };
  }

  return null;
}

// happy-dom reports the inline transform as the computed one but cannot read translate3d back
// as a matrix, so convert what the drawer drew into the matrix a browser would compute.
function syncComputedTransform(element: HTMLElement) {
  if (!element.style.transform.startsWith("translate3d")) return;

  const translate = parseTransform(element.style.transform);
  if (!translate || Number.isNaN(translate.x) || Number.isNaN(translate.y)) return;

  element.style.transform = `matrix(1, 0, 0, 1, ${translate.x}, ${translate.y})`;
}

/** Drawn translate on the main axis, positive toward closed. */
function position(element: HTMLElement, side: DrawerDirection) {
  const translate = parseTransform(element.style.transform);
  if (!translate) return null;

  // `+ 0` folds -0 into 0.
  return translate[SIDES[side].axis] * SIDES[side].close + 0;
}

function seedPosition(element: HTMLElement, side: DrawerDirection, value: number) {
  const translate = value * SIDES[side].close;

  element.style.transform =
    SIDES[side].axis === "y"
      ? `matrix(1, 0, 0, 1, 0, ${translate})`
      : `matrix(1, 0, 0, 1, ${translate}, 0)`;
}

function pointer(
  content: HTMLElement,
  side: DrawerDirection,
  { target = content, pointerType = "touch" }: { target?: HTMLElement; pointerType?: string } = {},
) {
  // `close` is the pointer travel from the start point toward closed; `cross` is the travel on
  // the other axis.
  function fire(type: string, ms: number, close: number, cross: number) {
    at(ms);
    syncComputedTransform(content);

    const { axis, close: sign } = SIDES[side];
    const main = close * sign;
    const x = START.x + (axis === "x" ? main : cross);
    const y = START.y + (axis === "y" ? main : cross);

    const event = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      pointerType,
      clientX: x,
      clientY: y,
    });

    Object.defineProperty(event, "pageX", { value: x });
    Object.defineProperty(event, "pageY", { value: y });
    fireEvent(target, event);
  }

  return {
    down: (ms: number) => fire("pointerdown", ms, 0, 0),
    move: (ms: number, close: number, cross = 0) => fire("pointermove", ms, close, cross),
    up: (ms: number, close: number, cross = 0) => fire("pointerup", ms, close, cross),
  };
}

function TestDrawer({ children, activeSnapPoint: initialSnapPoint, ...props }: DrawerRootProps) {
  const [activeSnapPoint, setActiveSnapPoint] = React.useState(initialSnapPoint);

  return (
    <DrawerRoot
      defaultOpen
      modal={false}
      activeSnapPoint={activeSnapPoint}
      setActiveSnapPoint={setActiveSnapPoint}
      {...props}
    >
      <DrawerContent>
        <DrawerTitle>Sheet</DrawerTitle>
        {children}
      </DrawerContent>
    </DrawerRoot>
  );
}

function renderDrawer(props: Partial<DrawerRootProps> = {}, children?: React.ReactNode) {
  const onOpenChange = mock(() => {});
  const onRelease = mock(() => {});
  const onDrag = mock(() => {});

  at(0);

  const utils = render(
    <TestDrawer onOpenChange={onOpenChange} onRelease={onRelease} onDrag={onDrag} {...props}>
      {children}
    </TestDrawer>,
  );

  const content = utils.container.ownerDocument.querySelector("[data-drawer]") as HTMLElement;

  spyOn(content, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    width: SHEET_SIZE,
    height: SHEET_SIZE,
    top: 0,
    left: 0,
    right: SHEET_SIZE,
    bottom: SHEET_SIZE,
    toJSON: () => {},
  });

  // Seed the identity matrix a sheet without snap points computes once a drag reset it. Before its
  // first drag the seed BottomSheet computes no transform, and the drag reads that as the fully
  // open position too.
  if (!props.snapPoints) seedPosition(content, props.direction ?? "bottom", 0);

  return { ...utils, content, onOpenChange, onRelease, onDrag };
}

function expectClosedByDrag(onOpenChange: ReturnType<typeof mock>) {
  expect(onOpenChange).toHaveBeenCalledTimes(1);
  expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ reason: "drag" }));
}

function markScrolled(element: HTMLElement, scrollTop: number) {
  Object.defineProperty(element, "scrollHeight", { configurable: true, value: 500 });
  Object.defineProperty(element, "clientHeight", { configurable: true, value: 100 });
  Object.defineProperty(element, "scrollTop", { configurable: true, value: scrollTop });
}

function selectText(element: HTMLElement) {
  const range = document.createRange();
  range.selectNodeContents(element);
  window.getSelection()?.addRange(range);
}

const originalSetPointerCapture = window.HTMLElement.prototype.setPointerCapture;

beforeAll(() => {
  window.HTMLElement.prototype.setPointerCapture = mock(() => {});
});

afterAll(() => {
  window.HTMLElement.prototype.setPointerCapture = originalSetPointerCapture;
});

afterEach(() => {
  window.getSelection()?.removeAllRanges();
  setSystemTime();
});

describe.each(["bottom", "top", "right", "left"] as const)("snap point 없는 드래그: %s", (side) => {
  it("25% 직전에서 천천히 놓으면 되돌리고 onRelease(true)를 부른다", () => {
    const { content, onOpenChange, onRelease } = renderDrawer({ direction: side });
    const p = pointer(content, side);

    p.down(1000);
    p.move(2000, 99);
    expect(position(content, side)).toBe(99);
    p.up(2000, 99);

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(content.style.transform).toBe("translate3d(0, 0, 0)");
    expect(onRelease).toHaveBeenCalledWith(expect.anything(), true);
  });

  it("25%에서 천천히 놓으면 닫고 onRelease(false)를 부른다", () => {
    const { content, onOpenChange, onRelease } = renderDrawer({ direction: side });
    const p = pointer(content, side);

    p.down(1000);
    p.move(2000, 100);
    p.up(2000, 100);

    expectClosedByDrag(onOpenChange);
    expect(onRelease).toHaveBeenCalledWith(expect.anything(), false);
  });

  it("0.4 px/ms를 넘으면 25% 전에도 닫는다", () => {
    const { content, onOpenChange } = renderDrawer({ direction: side });
    const p = pointer(content, side);

    p.down(1000);
    p.move(1090, 40);
    p.up(1090, 40);

    expectClosedByDrag(onOpenChange);
  });

  it("0.4 px/ms이면 25% 전에는 닫지 않는다", () => {
    const { content, onOpenChange } = renderDrawer({ direction: side });
    const p = pointer(content, side);

    p.down(1000);
    p.move(1100, 40);
    p.up(1100, 40);

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(content.style.transform).toBe("translate3d(0, 0, 0)");
  });

  it("열리는 쪽으로는 8·(ln(d+1)−2)만큼 저항을 주고 onDrag를 부르지 않는다", () => {
    const { content, onDrag, onRelease } = renderDrawer({ direction: side });
    const p = pointer(content, side);

    p.down(1000);
    p.move(1100, 20);
    expect(onDrag).toHaveBeenCalledTimes(1);

    p.move(1200, -3);
    expect(position(content, side)).toBe(0);

    p.move(1300, -20);
    expect(position(content, side)).toBeCloseTo(-8.36, 2);

    p.move(1400, -100);
    expect(position(content, side)).toBeCloseTo(-20.92, 2);
    expect(onDrag).toHaveBeenCalledTimes(1);

    p.up(1400, -100);
    expect(content.style.transform).toBe("translate3d(0, 0, 0)");
    expect(onRelease).toHaveBeenCalledWith(expect.anything(), true);
  });

  it("dismissible이 false면 끌리지 않는다", () => {
    const { content, onOpenChange, onRelease } = renderDrawer({
      direction: side,
      dismissible: false,
    });

    const p = pointer(content, side);

    p.down(1000);
    p.move(1050, 150);
    p.up(1050, 150);

    expect(position(content, side)).toBe(0);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onRelease).not.toHaveBeenCalled();
  });
});

describe("snap point 없는 드래그: 규칙 통합 뒤 바뀌는 동작", () => {
  it("놓을 때 시간이 흐르지 않았으면 속도를 0으로 보고 닫지 않는다", () => {
    const { content, onOpenChange, onRelease } = renderDrawer();
    const p = pointer(content, "bottom");

    p.down(1000);
    p.move(1000, 30);
    p.up(1000, 30);

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(content.style.transform).toBe("translate3d(0, 0, 0)");
    expect(onRelease).toHaveBeenCalledWith(expect.anything(), true);
  });

  it("저항 구간 안에서 놓아 위치가 0이어도 되돌리고 onRelease(true)를 부른다", () => {
    const { content, onRelease } = renderDrawer();
    const p = pointer(content, "bottom");

    p.down(1000);
    p.move(1100, 30);
    p.move(1200, -3);
    p.up(1200, -3);

    expect(content.style.transform).toBe("translate3d(0, 0, 0)");
    expect(onRelease).toHaveBeenCalledWith(expect.anything(), true);
  });

  it("snap point가 1개면 snap point 없는 규칙으로 25%에서 닫는다", () => {
    const { content, onOpenChange } = renderDrawer({ snapPoints: ["400px"] });
    const p = pointer(content, "bottom");

    p.down(1000);
    p.move(2000, 100);
    p.up(2000, 100);

    expectClosedByDrag(onOpenChange);
  });
});

describe("방향 판정", () => {
  it("세로 시트는 닫히는 쪽 slop 안에서 세로가 같거나 클 때 시작한다", () => {
    const { content } = renderDrawer();
    const p = pointer(content, "bottom");

    p.down(1000);
    p.move(1100, 5, 6);
    expect(position(content, "bottom")).toBe(0);

    p.move(1200, 6, 6);
    expect(position(content, "bottom")).toBe(6);
  });

  it("touch는 닫히는 쪽 주축 10px까지 각도를 본다", () => {
    const { content } = renderDrawer();
    const p = pointer(content, "bottom");

    p.down(1000);
    p.move(1100, 10, 11);
    expect(position(content, "bottom")).toBe(0);
  });

  it("가로 시트는 닫히는 쪽 주축이 교차축보다 클 때만 시작한다", () => {
    const { content } = renderDrawer({ direction: "right" });
    const p = pointer(content, "right");

    p.down(1000);
    p.move(1100, 5, 5);
    expect(position(content, "right")).toBe(0);

    p.move(1200, 6, 5);
    expect(position(content, "right")).toBe(6);
  });

  it("touch는 주축이 10px을 넘으면 각도 없이 시작한다", () => {
    const { content } = renderDrawer();
    const p = pointer(content, "bottom");

    p.down(1000);
    p.move(1100, 11, 30);
    expect(position(content, "bottom")).toBe(11);
  });

  it("mouse는 slop이 2px이다", () => {
    const touch = renderDrawer();
    const touchPointer = pointer(touch.content, "bottom");

    touchPointer.down(1000);
    touchPointer.move(1100, 3, 4);
    expect(position(touch.content, "bottom")).toBe(0);
    touch.unmount();

    const mouse = renderDrawer();
    const mousePointer = pointer(mouse.content, "bottom", { pointerType: "mouse" });

    mousePointer.down(1000);
    mousePointer.move(1100, 3, 4);
    expect(position(mouse.content, "bottom")).toBe(3);
  });

  it("열리는 쪽으로 움직이면 각도를 보지 않고 통과하고, 그 contact가 끝날 때까지 통과로 남는다", () => {
    const { content } = renderDrawer({ direction: "right" });
    const p = pointer(content, "right");

    p.down(1000);
    p.move(1100, -1, 8);
    expect(position(content, "right")).toBe(0);
    expect(content.style.transform).toStartWith("translate3d");

    p.move(1200, 3, 30);
    expect(position(content, "right")).toBe(3);
  });

  it("거절된 채 slop을 넘으면 그 contact를 버린다", () => {
    const { content, onOpenChange, onRelease } = renderDrawer();
    const p = pointer(content, "bottom");

    p.down(1000);
    p.move(1100, 3, 15);
    p.move(1200, 60);
    expect(position(content, "bottom")).toBe(0);

    p.up(1200, 60);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onRelease).not.toHaveBeenCalled();
  });

  it("handleOnly면 handle에서 시작한 contact는 방향 판정을 건너뛰고, content에서 시작한 contact는 무시한다", () => {
    const { content, getByTestId } = renderDrawer(
      { handleOnly: true },
      <DrawerHandle data-testid="handle" />,
    );

    const body = pointer(content, "bottom");
    body.down(1000);
    body.move(1100, 60);
    body.up(1100, 60);
    expect(position(content, "bottom")).toBe(0);

    const handle = pointer(content, "bottom", { target: getByTestId("handle") });
    handle.down(1200);
    handle.move(1300, 3, 15);
    expect(position(content, "bottom")).toBe(3);
  });
});

describe("드래그 허용 판정", () => {
  it.each(["bottom", "right"] as const)("SELECT에서 시작하면 끌지 않는다: %s", (side) => {
    const { content, getByTestId } = renderDrawer(
      { direction: side },
      <select data-testid="select" />,
    );

    const p = pointer(content, side, { target: getByTestId("select") });

    p.down(1000);
    p.move(1100, 50);
    expect(position(content, side)).toBe(0);
  });

  it.each(["bottom", "right"] as const)("data-no-drag 안에서 시작하면 끌지 않는다: %s", (side) => {
    const { content, getByTestId } = renderDrawer(
      { direction: side },
      <div data-no-drag="">
        <span data-testid="inner">inner</span>
      </div>,
    );

    const p = pointer(content, side, { target: getByTestId("inner") });

    p.down(1000);
    p.move(1100, 50);
    expect(position(content, side)).toBe(0);
  });

  it("선택된 텍스트가 있으면 끌지 않고, 선택이 풀리면 같은 contact에서 시작한다", () => {
    const { content, getByTestId } = renderDrawer({}, <p data-testid="text">text</p>);
    const p = pointer(content, "bottom");

    selectText(getByTestId("text"));
    p.down(1000);
    p.move(1100, 50);
    expect(position(content, "bottom")).toBe(0);

    window.getSelection()?.removeAllRanges();
    p.move(1200, 60);
    expect(position(content, "bottom")).toBe(60);
  });

  it("열린 뒤 500ms 동안은 끌지 않는다", () => {
    const { content } = renderDrawer();
    const p = pointer(content, "bottom");

    p.down(400);
    p.move(499, 50);
    expect(position(content, "bottom")).toBe(0);

    p.move(500, 60);
    expect(position(content, "bottom")).toBe(60);
  });

  it("막힌 뒤 100ms 안의 시도는 막고 막힌 시각을 갱신한다", () => {
    const { content } = renderDrawer();
    const p = pointer(content, "bottom");

    p.down(1000);
    p.move(1000, -30);
    p.up(1000, -30);
    expect(position(content, "bottom")).toBe(0);

    p.down(1050);
    p.move(1099, 50);
    expect(position(content, "bottom")).toBe(0);

    p.move(1198, 50);
    expect(position(content, "bottom")).toBe(0);

    p.move(1298, 60);
    expect(position(content, "bottom")).toBe(60);
  });

  it("끌기 전에 놓은 contact는 되돌리거나 닫지 않고 onRelease를 부르지 않는다", () => {
    const { content, onOpenChange, onRelease } = renderDrawer();
    const p = pointer(content, "bottom");

    p.down(100);
    p.move(150, 150);
    p.move(200, 200);
    p.up(600, 200);

    p.down(1000);
    p.up(1050, 0);

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onRelease).not.toHaveBeenCalled();
    expect(position(content, "bottom")).toBe(0);
  });

  it("멈춘 세로 시트를 열리는 쪽으로 끌면 막는다", () => {
    const { content } = renderDrawer();
    const p = pointer(content, "bottom");

    p.down(1000);
    p.move(1100, -30);
    expect(position(content, "bottom")).toBe(0);
  });

  it("스크롤된 조상 안에서 시작하면 끌지 않는다", () => {
    const { content, getByTestId } = renderDrawer(
      {},
      <div data-testid="scroller">
        <span data-testid="inner">inner</span>
      </div>,
    );

    markScrolled(getByTestId("scroller"), 20);
    const p = pointer(content, "bottom", { target: getByTestId("inner") });

    p.down(1000);
    p.move(1100, 50);
    expect(position(content, "bottom")).toBe(0);
  });

  it("맨 위까지 스크롤된 조상 안에서는 끈다", () => {
    const { content, getByTestId } = renderDrawer(
      {},
      <div data-testid="scroller">
        <span data-testid="inner">inner</span>
      </div>,
    );

    markScrolled(getByTestId("scroller"), 0);
    const p = pointer(content, "bottom", { target: getByTestId("inner") });

    p.down(1000);
    p.move(1100, 50);
    expect(position(content, "bottom")).toBe(50);
  });

  it("가로 시트는 열린 직후, 텍스트 선택, 스크롤된 조상, 열리는 쪽에도 막지 않는다", () => {
    const { content, getByTestId } = renderDrawer(
      { direction: "right" },
      <div data-testid="scroller">
        <span data-testid="inner">inner</span>
      </div>,
    );

    markScrolled(getByTestId("scroller"), 20);
    selectText(getByTestId("inner"));
    const p = pointer(content, "right", { target: getByTestId("inner") });

    p.down(100);
    p.move(150, -20);
    expect(position(content, "right")).toBeCloseTo(-8.36, 2);

    p.move(200, 50);
    expect(position(content, "right")).toBe(50);
  });

  it("밀려 있는 세로 시트는 텍스트 선택, 스크롤된 조상, 열리는 쪽보다 우선한다", () => {
    const { content, getByTestId } = renderDrawer(
      {},
      <div data-testid="scroller">
        <span data-testid="inner">inner</span>
      </div>,
    );

    markScrolled(getByTestId("scroller"), 20);
    selectText(getByTestId("inner"));
    seedPosition(content, "bottom", 20);
    const p = pointer(content, "bottom", { target: getByTestId("inner") });

    p.down(1000);
    p.move(1100, -30);
    expect(position(content, "bottom")).toBeCloseTo(-11.47, 2);
  });

  it("밀려 있어도 열린 뒤 500ms 동안은 끌지 않는다", () => {
    const { content } = renderDrawer();
    seedPosition(content, "bottom", 20);
    const p = pointer(content, "bottom");

    p.down(100);
    p.move(200, 50);
    expect(position(content, "bottom")).toBe(20);
  });
});

describe("snap point 드래그", () => {
  const snapPoints = ["200px", "400px", "600px"];
  const height = window.innerHeight;
  // Drawn translate of each snap point on a bottom sheet.
  const offsets = snapPoints.map((snapPoint) => height - Number.parseInt(snapPoint, 10));

  function renderSnapDrawer(activeSnapPoint: string, props: Partial<DrawerRootProps> = {}) {
    const utils = renderDrawer({ snapPoints, activeSnapPoint, ...props });

    return { ...utils, p: pointer(utils.content, "bottom") };
  }

  function swipe(p: ReturnType<typeof pointer>, close: number, duration: number) {
    p.down(1000);
    p.move(1000 + duration, close);
    p.up(1000 + duration, close);
  }

  it("2 px/ms를 넘게 위로 놓으면 마지막 snap point로 건너뛴다", () => {
    const { content, p } = renderSnapDrawer("200px");

    swipe(p, -30, 10);

    expect(position(content, "bottom")).toBe(offsets[2]!);
  });

  it("2 px/ms를 넘게 아래로 놓으면 닫고 onRelease(true)를 부른다", () => {
    const { onOpenChange, onRelease, p } = renderSnapDrawer("600px");

    swipe(p, 30, 10);

    expectClosedByDrag(onOpenChange);
    expect(onRelease).toHaveBeenCalledWith(expect.anything(), true);
  });

  it("dismissible이 false면 2 px/ms를 넘게 아래로 놓아도 첫 snap point로 간다", () => {
    const { content, onOpenChange, p } = renderSnapDrawer("600px", { dismissible: false });

    swipe(p, 30, 10);

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(position(content, "bottom")).toBe(offsets[0]!);
  });

  it("snapToSequentialPoint면 2 px/ms를 넘어도 한 칸만 간다", () => {
    const { content, p } = renderSnapDrawer("200px", { snapToSequentialPoint: true });

    swipe(p, -30, 10);

    expect(position(content, "bottom")).toBe(offsets[1]!);
  });

  it("0.4 px/ms를 넘으면 한 칸 간다", () => {
    const up = renderSnapDrawer("200px");
    swipe(up.p, -30, 50);
    expect(position(up.content, "bottom")).toBe(offsets[1]!);
    up.unmount();

    const down = renderSnapDrawer("400px");
    swipe(down.p, 30, 50);
    expect(position(down.content, "bottom")).toBe(offsets[0]!);
  });

  it("0.4 px/ms이면 가장 가까운 snap point로 간다", () => {
    const { content, p } = renderSnapDrawer("200px");

    swipe(p, -20, 50);

    expect(position(content, "bottom")).toBe(offsets[0]!);
  });

  it("한 칸 이동은 끈 거리가 viewport의 0.4배 미만일 때만이다", () => {
    const below = renderSnapDrawer("200px");
    swipe(below.p, -Math.floor(height * 0.4), 300);
    expect(position(below.content, "bottom")).toBe(offsets[1]!);
    below.unmount();

    const above = renderSnapDrawer("200px");
    swipe(above.p, -Math.ceil(height * 0.4), 300);
    expect(position(above.content, "bottom")).toBe(offsets[2]!);
  });

  it("천천히 놓으면 손가락 위치에서 가장 가까운 snap point로 가고, 닫지 않는다", () => {
    const toSecond = renderSnapDrawer("200px");
    swipe(toSecond.p, -150, 1000);
    expect(position(toSecond.content, "bottom")).toBe(offsets[1]!);
    toSecond.unmount();

    const back = renderSnapDrawer("200px");
    swipe(back.p, -90, 1000);
    expect(position(back.content, "bottom")).toBe(offsets[0]!);
    back.unmount();

    const far = renderSnapDrawer("400px");
    swipe(far.p, 500, 1000);
    expect(far.onOpenChange).not.toHaveBeenCalled();
    expect(position(far.content, "bottom")).toBe(offsets[0]!);
  });

  it("마지막 snap point에서 위로 빠르게 놓으면 마지막 snap point에 머문다", () => {
    const { content, onOpenChange, p } = renderSnapDrawer("600px");

    swipe(p, -30, 50);

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(position(content, "bottom")).toBe(offsets[2]!);
  });

  it("마지막 snap point로 간 뒤 500ms 동안은 끌지 않는다", () => {
    const { content, p } = renderSnapDrawer("200px");

    swipe(p, -30, 10);
    expect(position(content, "bottom")).toBe(offsets[2]!);

    p.down(1100);
    p.move(1509, 50);
    expect(position(content, "bottom")).toBe(offsets[2]!);

    p.move(1510, 60);
    expect(position(content, "bottom")).toBe(offsets[2]! + 60);
  });

  it("마지막 snap point에서 탭해도 500ms 잠금을 다시 걸지 않는다", () => {
    const { content, onRelease, p } = renderSnapDrawer("600px");

    p.down(1000);
    p.up(1050, 0);
    expect(onRelease).not.toHaveBeenCalled();

    p.down(1350);
    p.move(1400, 50);
    expect(position(content, "bottom")).toBe(offsets[2]! + 50);
  });

  it("첫 snap point에서 아래로 한 칸 속도로 놓으면 닫는다", () => {
    const { onOpenChange, p } = renderSnapDrawer("200px");

    swipe(p, 30, 50);

    expectClosedByDrag(onOpenChange);
  });

  it("onDrag에 fade 구간의 진행 비율을 넘긴다", () => {
    const belowFade = renderSnapDrawer("400px");
    belowFade.p.down(1000);
    belowFade.p.move(1100, -50);
    expect(belowFade.onDrag).toHaveBeenLastCalledWith(expect.anything(), 0.75);
    belowFade.unmount();

    const atFade = renderSnapDrawer("600px");
    atFade.p.down(1000);
    atFade.p.move(1100, 50);
    expect(atFade.onDrag).toHaveBeenLastCalledWith(expect.anything(), 0.25);
    atFade.unmount();

    const first = renderSnapDrawer("200px");
    first.p.down(1000);
    first.p.move(1100, -50);
    expect(first.onDrag).not.toHaveBeenCalled();
  });

  it("첫 snap point에서 아래로 한 칸 속도로 닫을 때 없는 snap point로 가지 않는다", () => {
    const { content, onOpenChange, p } = renderSnapDrawer("200px");

    swipe(p, 30, 50);

    expectClosedByDrag(onOpenChange);
    expect(content.style.transform).not.toContain("undefined");
  });

  it("dismissible이 false면 첫 snap point에서 아래로 한 칸 속도로 놓아도 첫 snap point로 간다", () => {
    const { content, onOpenChange, p } = renderSnapDrawer("200px", { dismissible: false });

    swipe(p, 30, 50);

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(position(content, "bottom")).toBe(offsets[0]!);
  });

  it("마지막 snap point 너머로 끌면 마지막 snap point에서 멈춘다", () => {
    const { content, p } = renderSnapDrawer("400px");

    p.down(1000);
    p.move(1100, -150);
    expect(position(content, "bottom")).toBe(offsets[1]! - 150);

    p.move(1200, -300);
    expect(position(content, "bottom")).toBe(offsets[2]!);
  });

  it("dismissible이 false면 어느 snap point에서든 첫 snap point까지 끌린다", () => {
    const { content, p } = renderSnapDrawer("400px", { dismissible: false });

    p.down(1000);
    p.move(1100, 100);
    expect(position(content, "bottom")).toBe(offsets[1]! + 100);

    p.move(1200, 300);
    expect(position(content, "bottom")).toBe(offsets[0]!);
  });
});
