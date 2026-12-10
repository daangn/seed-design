import { act, fireEvent, render } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, jest, mock, spyOn } from "bun:test";
import {
  DrawerCloseButton,
  DrawerContent,
  DrawerDescription,
  DrawerHandle,
  DrawerRoot,
  DrawerTitle,
  DrawerTrigger,
  type DrawerRootProps,
} from "./Drawer";

function mockRect(element: HTMLElement, size = 100) {
  return spyOn(element, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    width: size,
    height: size,
    top: 0,
    left: 0,
    right: size,
    bottom: size,
    toJSON: () => {},
  });
}

// happy-dom's fireEvent does not carry page coordinates onto the synthetic
// event, so build the native PointerEvent and pin pageX/pageY explicitly —
// the same data a real touch gesture delivers and what the swipe-threshold
// check reads.
function firePointer(type: string, element: HTMLElement, x: number, y: number) {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    pointerType: "touch",
    clientX: x,
    clientY: y,
  });

  Object.defineProperty(event, "pageX", { value: x });
  Object.defineProperty(event, "pageY", { value: y });
  fireEvent(element, event);
}

function setup(onItemClick: () => void) {
  const utils = render(
    <DrawerRoot defaultOpen dismissible direction="bottom" modal={false}>
      <DrawerContent>
        <DrawerTitle>Sheet</DrawerTitle>
        <DrawerDescription>Sheet body</DrawerDescription>
        <button type="button" data-testid="item" onClick={onItemClick}>
          item
        </button>
      </DrawerContent>
    </DrawerRoot>,
  );

  const content = utils.container.ownerDocument.querySelector("[data-drawer]") as HTMLElement;

  // getTranslate() reads getComputedStyle().transform, which happy-dom leaves
  // empty; seed an identity matrix and a measurable rect so onDrag doesn't throw.
  content.style.transform = "matrix(1, 0, 0, 1, 0, 0)";
  mockRect(content);

  return { ...utils, content, item: utils.getByTestId("item") };
}

describe("DrawerContent trailing-click suppression", () => {
  const originalSetPointerCapture = window.HTMLElement.prototype.setPointerCapture;

  beforeAll(() => {
    window.HTMLElement.prototype.setPointerCapture = mock(() => {});
  });

  afterAll(() => {
    window.HTMLElement.prototype.setPointerCapture = originalSetPointerCapture;
  });

  it("드래그가 swipe 임계값을 넘으면 뒤따르는 click을 억제한다", () => {
    const onItemClick = mock(() => {});
    const { content, item } = setup(onItemClick);

    firePointer("pointerdown", content, 50, 50);
    firePointer("pointermove", content, 50, 85); // +35px exceeds the 10px touch threshold
    firePointer("pointerup", content, 50, 85);
    fireEvent.click(item, { clientX: 50, clientY: 85 });

    expect(onItemClick).not.toHaveBeenCalled();
  });

  it("임계값을 넘지 않은 순수 tap은 click을 통과시킨다", () => {
    const onItemClick = mock(() => {});
    const { content, item } = setup(onItemClick);

    firePointer("pointerdown", content, 50, 50);
    firePointer("pointermove", content, 52, 53); // within the threshold
    firePointer("pointerup", content, 52, 53);
    fireEvent.click(item, { clientX: 52, clientY: 53 });

    expect(onItemClick).toHaveBeenCalledTimes(1);
  });

  it("click 없이 끝난 드래그 뒤의 깨끗한 tap은 다음 pointerdown에서 리셋되어 통과한다", () => {
    const onItemClick = mock(() => {});
    const { content, item } = setup(onItemClick);

    // iOS does not synthesize a click after a long drag, so the gesture ends without one.
    firePointer("pointerdown", content, 50, 50);
    firePointer("pointermove", content, 50, 85);
    firePointer("pointerup", content, 50, 85);

    // The next pointerdown resets the drag state, so the tap must click normally.
    firePointer("pointerdown", content, 50, 50);
    firePointer("pointermove", content, 51, 51);
    firePointer("pointerup", content, 51, 51);
    fireEvent.click(item, { clientX: 51, clientY: 51 });

    expect(onItemClick).toHaveBeenCalledTimes(1);
  });
});

describe("DrawerHandle 탭", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  function tapHandle(props: DrawerRootProps) {
    jest.useFakeTimers();

    const utils = render(
      <DrawerRoot defaultOpen {...props}>
        <DrawerContent>
          <DrawerHandle data-testid="handle" />
          <DrawerTitle>Sheet</DrawerTitle>
        </DrawerContent>
      </DrawerRoot>,
    );

    fireEvent.click(utils.getByTestId("handle"));

    act(() => {
      jest.advanceTimersByTime(120);
    });

    return utils;
  }

  it("snap point가 없고 dismissible이면 닫는다", () => {
    const onOpenChange = mock(() => {});

    tapHandle({ onOpenChange });

    expect(onOpenChange).toHaveBeenCalledTimes(1);

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "handleClickOnLastSnapPoint" }),
    );
  });

  it("snap point가 없고 dismissible이 false면 닫지 않는다", () => {
    const onOpenChange = mock(() => {});

    tapHandle({ onOpenChange, dismissible: false });

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("마지막 snap point에서 dismissible이 false면 닫지도 snap point를 바꾸지도 않는다", () => {
    const onOpenChange = mock(() => {});
    const setActiveSnapPoint = mock(() => {});

    tapHandle({
      onOpenChange,
      dismissible: false,
      snapPoints: ["100px", "300px"],
      activeSnapPoint: "300px",
      setActiveSnapPoint,
    });

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(setActiveSnapPoint).not.toHaveBeenCalled();
  });

  it("마지막이 아닌 snap point에서는 다음 snap point로 이동한다", () => {
    const setActiveSnapPoint = mock((_snapPoint: number | string | null) => {});

    tapHandle({
      dismissible: false,
      snapPoints: ["100px", "300px"],
      activeSnapPoint: "100px",
      setActiveSnapPoint,
    });

    expect(setActiveSnapPoint).toHaveBeenCalledTimes(1);
    expect(setActiveSnapPoint.mock.calls[0]?.[0]).toBe("300px");
  });
});

describe("DrawerCloseButton", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("closeDrawer를 거치지 않아 onClose를 부르지 않고 snap point를 되돌리지 않는다", () => {
    jest.useFakeTimers();

    const onOpenChange = mock(() => {});
    const onClose = mock(() => {});
    const setActiveSnapPoint = mock((_snapPoint: number | string | null) => {});

    const { getByTestId } = render(
      <DrawerRoot
        defaultOpen
        snapPoints={["100px", "300px"]}
        onOpenChange={onOpenChange}
        onClose={onClose}
        setActiveSnapPoint={setActiveSnapPoint}
      >
        <DrawerContent>
          <DrawerHandle data-testid="handle" />
          <DrawerTitle>Sheet</DrawerTitle>
          <DrawerCloseButton data-testid="close" />
        </DrawerContent>
      </DrawerRoot>,
    );

    fireEvent.click(getByTestId("handle"));

    act(() => {
      jest.advanceTimersByTime(120);
    });

    expect(setActiveSnapPoint.mock.calls.map(([snapPoint]) => snapPoint)).toEqual(["300px"]);

    fireEvent.click(getByTestId("close"));

    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(onOpenChange).toHaveBeenCalledTimes(1);

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "closeButton" }),
    );

    expect(onClose).not.toHaveBeenCalled();
    expect(setActiveSnapPoint.mock.calls.map(([snapPoint]) => snapPoint)).toEqual(["300px"]);
  });
});

describe("DrawerRoot onAnimationEnd", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("lazyMount로 처음 열 때도 mount된 content의 애니메이션이 끝날 때 호출한다", () => {
    jest.useFakeTimers();

    const onAnimationEnd = mock((_open: boolean) => {});

    const { getByTestId } = render(
      <DrawerRoot lazyMount onAnimationEnd={onAnimationEnd}>
        <DrawerTrigger data-testid="trigger" />
        <DrawerContent data-testid="content">
          <DrawerTitle>Sheet</DrawerTitle>
        </DrawerContent>
      </DrawerRoot>,
    );

    fireEvent.click(getByTestId("trigger"));

    const content = getByTestId("content");
    fireEvent.animationStart(content, { animationName: "enter" });

    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(onAnimationEnd).not.toHaveBeenCalled();

    fireEvent.animationEnd(content, { animationName: "enter" });
    expect(onAnimationEnd.mock.calls).toEqual([[true]]);
  });

  it("content의 animationend 전파를 막아도 호출한다", () => {
    const onAnimationEnd = mock((_open: boolean) => {});

    const { getByTestId } = render(
      <DrawerRoot defaultOpen onAnimationEnd={onAnimationEnd}>
        <DrawerContent data-testid="content" onAnimationEnd={(e) => e.stopPropagation()}>
          <DrawerTitle>Sheet</DrawerTitle>
        </DrawerContent>
      </DrawerRoot>,
    );

    const content = getByTestId("content");
    fireEvent.animationStart(content, { animationName: "enter" });
    fireEvent.animationEnd(content, { animationName: "enter" });

    expect(onAnimationEnd.mock.calls).toEqual([[true]]);
  });
});
