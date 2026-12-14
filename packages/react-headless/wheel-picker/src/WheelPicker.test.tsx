import { act, fireEvent, render } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, jest, mock } from "bun:test";
import * as React from "react";
import { WheelPickerColumn, WheelPickerRoot } from "./WheelPicker";
import { getCentralPhysicalIndex, getPhysicalOptionCount } from "./utils";

const options = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
  { value: "c", label: "C" },
];

function TestWheelPicker({
  onValueChange,
  onIndexChange,
  value,
  defaultValue = "a",
  loop = false,
  disabled,
  readOnly,
  pickerOptions = options,
  valueChangeBehavior,
}: {
  onValueChange?: (value: string) => void;
  onIndexChange?: (index: number, value: string) => void;
  value?: string;
  defaultValue?: string;
  loop?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  pickerOptions?: typeof options;
  valueChangeBehavior?: ScrollBehavior;
}) {
  return (
    <WheelPickerRoot
      aria-label="테스트 피커"
      itemSize={40}
      visibleItemCount={5}
      disabled={disabled}
      readOnly={readOnly}
    >
      <WheelPickerColumn
        aria-label="테스트 컬럼"
        options={pickerOptions}
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        onIndexChange={onIndexChange}
        loop={loop}
        valueChangeBehavior={valueChangeBehavior}
      />
    </WheelPickerRoot>
  );
}

describe("WheelPicker", () => {
  const originalScrollTo = HTMLElement.prototype.scrollTo;
  const originalMatchMedia = window.matchMedia;
  const originalRequestAnimationFrame = window.requestAnimationFrame;
  const originalCancelAnimationFrame = window.cancelAnimationFrame;
  const originalSetPointerCapture = HTMLElement.prototype.setPointerCapture;
  const originalHasPointerCapture = HTMLElement.prototype.hasPointerCapture;
  const originalReleasePointerCapture = HTMLElement.prototype.releasePointerCapture;
  const setPointerCapture = mock(() => {});
  let animationFrameTime = 0;

  beforeAll(() => {
    HTMLElement.prototype.scrollTo = function scrollTo(options) {
      if (typeof options === "object" && options.top !== undefined) {
        this.scrollTop = options.top;
      }
    };
    window.matchMedia = mock(() => ({
      matches: false,
      media: "",
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));
    window.requestAnimationFrame = (callback) => {
      animationFrameTime += 16;
      callback(animationFrameTime);
      return 1;
    };
    window.cancelAnimationFrame = () => {};
    HTMLElement.prototype.setPointerCapture = setPointerCapture;
    HTMLElement.prototype.hasPointerCapture = mock(() => true);
    HTMLElement.prototype.releasePointerCapture = mock(() => {});
  });

  afterAll(() => {
    HTMLElement.prototype.scrollTo = originalScrollTo;
    window.matchMedia = originalMatchMedia;
    window.requestAnimationFrame = originalRequestAnimationFrame;
    window.cancelAnimationFrame = originalCancelAnimationFrame;
    HTMLElement.prototype.setPointerCapture = originalSetPointerCapture;
    HTMLElement.prototype.hasPointerCapture = originalHasPointerCapture;
    HTMLElement.prototype.releasePointerCapture = originalReleasePointerCapture;
  });

  it("group과 spinbutton 접근성 속성을 제공한다", () => {
    const { getByRole } = render(<TestWheelPicker defaultValue="b" />);
    const group = getByRole("group");
    const column = getByRole("spinbutton");

    expect(group).toHaveAttribute("aria-label", "테스트 피커");
    expect(column).toHaveAttribute("aria-valuemin", "0");
    expect(column).toHaveAttribute("aria-valuemax", "2");
    expect(column).toHaveAttribute("aria-valuenow", "1");
    expect(column).toHaveAttribute("aria-valuetext", "B");
    expect(column.children).toHaveLength(3);
    expect(column.children[0]).toHaveAttribute("aria-hidden", "true");
  });

  it("반복 렌더링 개수를 제한된 공식으로 계산한다", () => {
    expect(getPhysicalOptionCount(1, 5, true)).toBe(1);
    expect(getPhysicalOptionCount(2, 5, true)).toBe(122);
    expect(getPhysicalOptionCount(12, 5, true)).toBe(132);
    expect(getPhysicalOptionCount(60, 5, true)).toBe(180);

    const { getByRole } = render(<TestWheelPicker loop />);
    const column = getByRole("spinbutton");
    expect(column.children).toHaveLength(getPhysicalOptionCount(options.length, 5, true));
    expect(column.querySelectorAll("[data-selected]")).toHaveLength(1);
  });

  it("스크롤이 정착한 뒤 논리값을 한 번만 변경한다", () => {
    jest.useFakeTimers();
    const onValueChange = mock(() => {});
    const { getByRole } = render(<TestWheelPicker onValueChange={onValueChange} />);
    const column = getByRole("spinbutton");

    column.scrollTop = 40;
    fireEvent.scroll(column);
    fireEvent.scroll(column);

    expect(onValueChange).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(120);
    });

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("b", { stepDelta: 1 });

    fireEvent(column, new Event("scrollend"));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it("사용자 스크롤 중 통과한 각 논리 인덱스를 정착 전에 순서대로 알린다", () => {
    jest.useFakeTimers();
    const onIndexChange = mock((_index: number, _value: string) => {});
    const onValueChange = mock(() => {});
    const { getByRole } = render(
      <TestWheelPicker onIndexChange={onIndexChange} onValueChange={onValueChange} />,
    );
    const column = getByRole("spinbutton");

    fireEvent.touchStart(column, { touches: [{ clientY: 100 }] });
    column.scrollTop = 80;
    fireEvent.scroll(column);

    expect(onIndexChange.mock.calls).toEqual([
      [1, "b"],
      [2, "c"],
    ]);
    expect(onValueChange).not.toHaveBeenCalled();

    fireEvent.touchEnd(column, { touches: [] });
    act(() => jest.advanceTimersByTime(120));

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("c", { stepDelta: 2 });
    jest.useRealTimers();
  });

  it("터치 중에는 값을 커밋하지 않고 손을 뗀 뒤 스크롤이 정착하면 커밋한다", () => {
    jest.useFakeTimers();
    const onValueChange = mock(() => {});
    const { getByRole } = render(<TestWheelPicker onValueChange={onValueChange} />);
    const column = getByRole("spinbutton");

    fireEvent.touchStart(column, { touches: [{ clientY: 100 }] });
    column.scrollTop = 40;
    fireEvent.scroll(column);
    fireEvent(column, new Event("scrollend"));

    act(() => {
      jest.advanceTimersByTime(120);
    });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(column.children[1]).toHaveAttribute("data-selected");

    fireEvent.touchEnd(column, { touches: [] });
    act(() => {
      jest.advanceTimersByTime(120);
    });

    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("b", { stepDelta: 1 });
    jest.useRealTimers();
  });

  it("터치로 받은 포커스는 blur 전까지 포인터 포커스로 표시한다", () => {
    const { getByRole } = render(<TestWheelPicker />);
    const column = getByRole("spinbutton");

    fireEvent.touchStart(column, { touches: [{ clientY: 100 }] });
    fireEvent.focus(column);

    expect(column).toHaveAttribute("data-wheel-picker-pointer-focus");

    fireEvent.touchEnd(column, { touches: [] });
    expect(column).toHaveAttribute("data-wheel-picker-pointer-focus");

    fireEvent.blur(column);
    expect(column).not.toHaveAttribute("data-wheel-picker-pointer-focus");
  });

  it("터치 포커스에서 키보드 조작을 시작하면 포인터 포커스를 해제한다", () => {
    const { getByRole } = render(<TestWheelPicker />);
    const column = getByRole("spinbutton");

    fireEvent.touchStart(column, { touches: [{ clientY: 100 }] });
    fireEvent.focus(column);
    fireEvent.keyDown(column, { key: "ArrowDown" });

    expect(column).not.toHaveAttribute("data-wheel-picker-pointer-focus");
  });

  it("마우스로 항목을 누를 때는 드래그 전까지 포인터 캡처를 시작하지 않는다", () => {
    jest.useFakeTimers();
    setPointerCapture.mockClear();
    const onValueChange = mock(() => {});

    try {
      const { getByRole } = render(<TestWheelPicker onValueChange={onValueChange} />);
      const column = getByRole("spinbutton");
      const option = column.children[1];

      fireEvent.pointerDown(option, {
        pointerId: 1,
        pointerType: "mouse",
        button: 0,
        clientY: 100,
      });

      expect(setPointerCapture).not.toHaveBeenCalled();

      fireEvent.pointerUp(option, {
        pointerId: 1,
        pointerType: "mouse",
        button: 0,
        clientY: 100,
      });
      fireEvent.click(option);
      act(() => jest.advanceTimersByTime(120));

      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange).toHaveBeenCalledWith("b", { stepDelta: 1 });
    } finally {
      jest.useRealTimers();
    }
  });

  it("마우스 드래그를 놓으면 속도를 이어받아 부드럽게 정착한다", () => {
    jest.useFakeTimers();
    const requestAnimationFrame = window.requestAnimationFrame;
    const cancelAnimationFrame = window.cancelAnimationFrame;
    let frameTime = 0;
    window.requestAnimationFrame = (callback) =>
      setTimeout(() => {
        frameTime += 16;
        callback(frameTime);
      }, 16) as unknown as number;
    window.cancelAnimationFrame = (handle) => clearTimeout(handle);
    const onValueChange = mock(() => {});
    const momentumOptions = [
      ...options,
      { value: "d", label: "D" },
      { value: "e", label: "E" },
      { value: "f", label: "F" },
    ];
    const { getByRole } = render(
      <TestWheelPicker pickerOptions={momentumOptions} onValueChange={onValueChange} />,
    );
    const column = getByRole("spinbutton");
    setPointerCapture.mockClear();

    fireEvent.pointerDown(column, {
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
      clientY: 100,
    });
    expect(column).toHaveAttribute("data-wheel-picker-dragging");
    expect(setPointerCapture).not.toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(16));
    fireEvent.pointerMove(column, {
      pointerId: 1,
      pointerType: "mouse",
      clientY: 30,
    });
    expect(setPointerCapture).toHaveBeenCalledWith(1);
    expect(column.scrollTop).toBe(70);
    expect(column.children[2]).toHaveAttribute("data-selected");

    act(() => jest.advanceTimersByTime(16));
    fireEvent.pointerUp(column, {
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
      clientY: 30,
    });
    fireEvent.click(column.children[0]);

    expect(column.scrollTop).toBe(70);
    expect(column).toHaveAttribute("data-wheel-picker-scrolling");

    act(() => jest.advanceTimersByTime(400));

    expect(column).not.toHaveAttribute("data-wheel-picker-dragging");
    expect(column).not.toHaveAttribute("data-wheel-picker-scrolling");
    expect(column.scrollTop).toBe(200);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("f", { stepDelta: 5 });
    window.requestAnimationFrame = requestAnimationFrame;
    window.cancelAnimationFrame = cancelAnimationFrame;
    jest.useRealTimers();
  });

  it("마우스 조작 후 컬럼에 포커스를 유지해 키보드로 이어서 조작한다", () => {
    const { getByRole } = render(<TestWheelPicker />);
    const column = getByRole("spinbutton");

    fireEvent.pointerDown(column, {
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
      clientY: 100,
    });

    expect(column).toHaveFocus();
    expect(column).toHaveAttribute("data-wheel-picker-pointer-focus");
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "ArrowDown" });
    expect(column.scrollTop).toBe(40);

    fireEvent.blur(column);
    expect(column).not.toHaveAttribute("data-wheel-picker-pointer-focus");
  });

  it("드래그 임계값 전에는 스크롤 위치를 변경하지 않는다", () => {
    const { getByRole } = render(<TestWheelPicker />);
    const column = getByRole("spinbutton");

    fireEvent.pointerDown(column, {
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
      clientY: 100,
    });
    fireEvent.pointerMove(column, {
      pointerId: 1,
      pointerType: "mouse",
      clientY: 98,
    });

    expect(column.scrollTop).toBe(0);

    fireEvent.pointerUp(column, {
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
      clientY: 98,
    });
    expect(column).not.toHaveAttribute("data-wheel-picker-dragging");
    expect(column.scrollTop).toBe(0);
  });

  it("포인터 캡처가 이미 해제된 경우에도 드래그 정리를 완료한다", () => {
    const previousHasPointerCapture = HTMLElement.prototype.hasPointerCapture;
    const previousReleasePointerCapture = HTMLElement.prototype.releasePointerCapture;
    HTMLElement.prototype.hasPointerCapture = mock(() => false);
    HTMLElement.prototype.releasePointerCapture = mock(() => {
      throw new DOMException("Pointer capture is not active", "NotFoundError");
    });

    try {
      const { getByRole } = render(<TestWheelPicker />);
      const column = getByRole("spinbutton");

      fireEvent.pointerDown(column, {
        pointerId: 1,
        pointerType: "mouse",
        button: 0,
        clientY: 100,
      });
      fireEvent.pointerUp(column, {
        pointerId: 1,
        pointerType: "mouse",
        button: 0,
        clientY: 100,
      });

      expect(column).not.toHaveAttribute("data-wheel-picker-dragging");
      expect(HTMLElement.prototype.releasePointerCapture).not.toHaveBeenCalled();
    } finally {
      HTMLElement.prototype.hasPointerCapture = previousHasPointerCapture;
      HTMLElement.prototype.releasePointerCapture = previousReleasePointerCapture;
    }
  });

  it("터치 포인터는 마우스 드래그 처리에 개입하지 않는다", () => {
    const { getByRole } = render(<TestWheelPicker />);
    const column = getByRole("spinbutton");

    fireEvent.pointerDown(column, {
      pointerId: 1,
      pointerType: "touch",
      button: 0,
      clientY: 100,
    });
    fireEvent.pointerMove(column, {
      pointerId: 1,
      pointerType: "touch",
      clientY: 20,
    });

    expect(column).not.toHaveAttribute("data-wheel-picker-dragging");
    expect(column.scrollTop).toBe(0);
  });

  it("loop 모드에서 touch scroll 중에는 재배치하지 않고 정착 후 중앙으로 이동한다", () => {
    jest.useFakeTimers();
    const onValueChange = mock(() => {});
    const { getByRole } = render(
      <TestWheelPicker loop defaultValue="a" onValueChange={onValueChange} />,
    );
    const column = getByRole("spinbutton");
    const physicalOptionCount = getPhysicalOptionCount(options.length, 5, true);
    const nearEndPhysicalIndex = physicalOptionCount - 2;

    fireEvent.touchStart(column, { touches: [{ clientY: 100 }] });
    column.scrollTop = nearEndPhysicalIndex * 40 + 10;
    fireEvent.scroll(column);

    const logicalIndex = nearEndPhysicalIndex % options.length;
    const centralPhysicalIndex = getCentralPhysicalIndex(logicalIndex, options.length, 5, true);

    expect(column.scrollTop).toBe(nearEndPhysicalIndex * 40 + 10);
    expect(column.children[nearEndPhysicalIndex]).toHaveAttribute("data-selected");

    act(() => {
      jest.advanceTimersByTime(120);
    });
    expect(onValueChange).not.toHaveBeenCalled();

    fireEvent.touchEnd(column, { touches: [] });
    act(() => {
      jest.advanceTimersByTime(120);
    });

    expect(column.scrollTop).toBe(centralPhysicalIndex * 40);
    expect(column.children[centralPhysicalIndex]).toHaveAttribute("data-selected");
    expect(onValueChange).toHaveBeenCalledWith(options[logicalIndex].value, {
      stepDelta: expect.any(Number),
    });
    jest.useRealTimers();
  });

  it("loop 모드에서 경계와 먼 위치에 정착하면 현재 복제본을 유지한다", () => {
    jest.useFakeTimers();
    const onValueChange = mock(() => {});
    const { getByRole } = render(
      <TestWheelPicker loop defaultValue="a" onValueChange={onValueChange} />,
    );
    const column = getByRole("spinbutton");
    const centralPhysicalIndex = getCentralPhysicalIndex(0, options.length, 5, true);
    const settledPhysicalIndex = centralPhysicalIndex + options.length * 5 + 1;

    fireEvent.touchStart(column, { touches: [{ clientY: 100 }] });
    column.scrollTop = settledPhysicalIndex * 40;
    fireEvent.scroll(column);
    fireEvent.touchEnd(column, { touches: [] });

    act(() => {
      jest.advanceTimersByTime(120);
    });

    expect(column.scrollTop).toBe(settledPhysicalIndex * 40);
    expect(column.children[settledPhysicalIndex]).toHaveAttribute("data-selected");
    expect(onValueChange).toHaveBeenCalledWith("b", { stepDelta: 16 });
    jest.useRealTimers();
  });

  it("loop 모드에서 wheel 관성이 경계에 닿기 전에 동일한 논리 위치로 재배치한다", () => {
    jest.useFakeTimers();
    const requestAnimationFrame = window.requestAnimationFrame;
    const cancelAnimationFrame = window.cancelAnimationFrame;
    let frameTime = 0;
    window.requestAnimationFrame = (callback) =>
      setTimeout(() => {
        frameTime += 16;
        callback(frameTime);
      }, 16) as unknown as number;
    window.cancelAnimationFrame = (handle) => clearTimeout(handle);
    const onRender = mock(() => {});
    const onValueChange = mock(() => {});
    const { getByRole } = render(
      <React.Profiler id="wheel-picker" onRender={onRender}>
        <TestWheelPicker loop defaultValue="a" onValueChange={onValueChange} />
      </React.Profiler>,
    );
    const column = getByRole("spinbutton");
    const initialCommitCount = onRender.mock.calls.length;
    const physicalOptionCount = getPhysicalOptionCount(options.length, 5, true);
    const maxScrollTop = (physicalOptionCount - 1) * 40;

    column.scrollTop = 50;
    fireEvent.wheel(column, { deltaY: -160 });

    expect(column).toHaveAttribute("data-wheel-picker-scrolling");
    const recenteredNearEndIndex = Math.round(column.scrollTop / 40);
    expect(column.scrollTop).toBeGreaterThan((physicalOptionCount / 2) * 40);
    expect(recenteredNearEndIndex % options.length).toBe(1);
    expect(column.children[recenteredNearEndIndex]).toHaveAttribute("data-selected");

    column.scrollTop = (physicalOptionCount - 2) * 40 + 10;
    fireEvent.wheel(column, { deltaY: 160 });

    const recenteredNearStartIndex = Math.round(column.scrollTop / 40);
    expect(column.scrollTop).toBeLessThan((physicalOptionCount / 2) * 40);
    expect(recenteredNearStartIndex % options.length).toBe(1);
    expect(column.children[recenteredNearStartIndex]).toHaveAttribute("data-selected");

    let reachedPhysicalBoundary = false;
    const applyWheelMomentum = (deltaY: number) => {
      fireEvent.wheel(column, { deltaY });
      column.scrollTop = Math.min(Math.max(column.scrollTop + deltaY, 0), maxScrollTop);
      fireEvent.scroll(column);
      reachedPhysicalBoundary ||= column.scrollTop <= 0 || column.scrollTop >= maxScrollTop;
    };

    column.scrollTop = getCentralPhysicalIndex(0, options.length, 5, true) * 40;
    for (let index = 0; index < 80; index++) applyWheelMomentum(-160);
    for (let index = 0; index < 160; index++) applyWheelMomentum(160);
    column.scrollTop += 10;
    fireEvent.scroll(column);

    fireEvent(column, new Event("scrollend"));
    expect(reachedPhysicalBoundary).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onRender).toHaveBeenCalledTimes(initialCommitCount);

    act(() => {
      jest.advanceTimersByTime(120);
    });

    expect(column).toHaveAttribute("data-wheel-picker-scrolling");
    expect(onValueChange).not.toHaveBeenCalled();

    fireEvent(column, new Event("scrollend"));
    expect(column).toHaveAttribute("data-wheel-picker-scrolling");
    expect(onValueChange).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(200);
    });

    expect(column).not.toHaveAttribute("data-wheel-picker-scrolling");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    window.requestAnimationFrame = requestAnimationFrame;
    window.cancelAnimationFrame = cancelAnimationFrame;
    jest.useRealTimers();
  });

  it("스크롤 중에는 React commit 없이 선택 표시만 갱신한다", () => {
    jest.useFakeTimers();
    const onRender = mock(() => {});
    const { getByRole, rerender } = render(
      <React.Profiler id="wheel-picker" onRender={onRender}>
        <TestWheelPicker />
      </React.Profiler>,
    );
    const initialCommitCount = onRender.mock.calls.length;
    const column = getByRole("spinbutton");

    column.scrollTop = 40;
    fireEvent.scroll(column);

    expect(onRender).toHaveBeenCalledTimes(initialCommitCount);
    expect(column.children[1]).toHaveAttribute("data-selected");

    rerender(
      <React.Profiler id="wheel-picker" onRender={onRender}>
        <TestWheelPicker />
      </React.Profiler>,
    );

    expect(column.querySelectorAll("[data-selected]")).toHaveLength(1);
    expect(column.children[1]).toHaveAttribute("data-selected");
    jest.useRealTimers();
  });

  it("indicator와 겹치는 구간을 스크롤 중인 item에 노출한다", () => {
    jest.useFakeTimers();
    const { getByRole } = render(<TestWheelPicker />);
    const column = getByRole("spinbutton");

    column.scrollTop = 20;
    fireEvent.scroll(column);

    expect(column.children[0]?.hasAttribute("data-wheel-picker-indicator-overlap")).toBe(true);
    expect(
      (column.children[0] as HTMLElement).style.getPropertyValue(
        "--seed-wheel-picker-indicator-overlap-start",
      ),
    ).toBe("50%");
    expect(
      (column.children[0] as HTMLElement).style.getPropertyValue(
        "--seed-wheel-picker-indicator-overlap-end",
      ),
    ).toBe("100%");
    expect(column.children[1]?.hasAttribute("data-wheel-picker-indicator-overlap")).toBe(true);
    expect(
      (column.children[1] as HTMLElement).style.getPropertyValue(
        "--seed-wheel-picker-indicator-overlap-start",
      ),
    ).toBe("0%");
    expect(
      (column.children[1] as HTMLElement).style.getPropertyValue(
        "--seed-wheel-picker-indicator-overlap-end",
      ),
    ).toBe("50%");

    expect(column.children[2]?.hasAttribute("data-wheel-picker-indicator-overlap")).toBe(false);
    jest.useRealTimers();
  });

  it("키보드로 이전·다음과 처음·끝 항목을 선택한다", () => {
    jest.useFakeTimers();
    const onValueChange = mock(() => {});
    const { getByRole } = render(
      <TestWheelPicker defaultValue="b" onValueChange={onValueChange} />,
    );
    const column = getByRole("spinbutton");

    fireEvent.keyDown(column, { key: "End" });
    act(() => jest.advanceTimersByTime(120));
    expect(onValueChange).toHaveBeenLastCalledWith("c", { stepDelta: 1 });

    column.scrollTop = 80;
    fireEvent.keyDown(column, { key: "Home" });
    act(() => jest.advanceTimersByTime(120));
    expect(onValueChange).toHaveBeenLastCalledWith("a", { stepDelta: -2 });
    jest.useRealTimers();
  });

  it("smooth scroll 중 연속 Arrow 입력을 마지막 목표 위치부터 계산한다", () => {
    jest.useFakeTimers();
    const scrollTargets: number[] = [];
    const previousScrollTo = HTMLElement.prototype.scrollTo;
    HTMLElement.prototype.scrollTo = function scrollTo(options) {
      if (typeof options === "object" && options.top !== undefined) {
        scrollTargets.push(options.top);
      }
    };
    const { getByRole } = render(<TestWheelPicker defaultValue="a" />);
    const column = getByRole("spinbutton");

    fireEvent.keyDown(column, { key: "ArrowDown" });
    fireEvent.keyDown(column, { key: "ArrowDown" });

    expect(scrollTargets).toEqual([40, 80]);
    HTMLElement.prototype.scrollTo = previousScrollTo;
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it("loop 모드에서 Arrow 키를 길게 눌러도 반복 렌더링 경계에 닿지 않는다", () => {
    jest.useFakeTimers();
    const scrollCalls: Array<{ top: number; behavior: ScrollBehavior | undefined }> = [];
    const previousScrollTo = HTMLElement.prototype.scrollTo;
    HTMLElement.prototype.scrollTo = function scrollTo(options) {
      if (typeof options === "object" && options.top !== undefined) {
        scrollCalls.push({ top: options.top, behavior: options.behavior });
        this.scrollTop = options.top;
      }
    };
    const onValueChange = mock(() => {});
    const { getByRole } = render(
      <TestWheelPicker loop defaultValue="a" onValueChange={onValueChange} />,
    );
    const column = getByRole("spinbutton");
    const physicalOptionCount = getPhysicalOptionCount(options.length, 5, true);
    const maxScrollTop = (physicalOptionCount - 1) * 40;

    fireEvent.keyDown(column, { key: "ArrowDown" });
    for (let index = 0; index < physicalOptionCount * 2; index++) {
      fireEvent.keyDown(column, { key: "ArrowDown", repeat: true });
    }

    expect(scrollCalls[0]?.behavior).toBe("smooth");
    expect(scrollCalls.slice(1).every((call) => call.behavior === "auto")).toBe(true);
    expect(scrollCalls.every((call) => call.top > 0 && call.top < maxScrollTop)).toBe(true);
    expect(column.scrollTop).toBeGreaterThan(0);
    expect(column.scrollTop).toBeLessThan(maxScrollTop);

    act(() => jest.advanceTimersByTime(120));
    expect(onValueChange).toHaveBeenLastCalledWith("b", { stepDelta: expect.any(Number) });

    HTMLElement.prototype.scrollTo = previousScrollTo;
    jest.useRealTimers();
  });

  it("loop 모드에서 Arrow 키가 양 끝을 순환한다", () => {
    jest.useFakeTimers();
    const onValueChange = mock(() => {});
    const { getByRole } = render(
      <TestWheelPicker loop defaultValue="a" onValueChange={onValueChange} />,
    );
    const column = getByRole("spinbutton");

    fireEvent.keyDown(column, { key: "ArrowUp" });
    act(() => jest.advanceTimersByTime(120));

    expect(onValueChange).toHaveBeenCalledWith("c", { stepDelta: -1 });
    jest.useRealTimers();
  });

  it("disabled와 readOnly에서는 값 변경과 통과 항목 알림을 차단한다", () => {
    jest.useFakeTimers();
    const disabledChange = mock(() => {});
    const readOnlyChange = mock(() => {});
    const readOnlyIndexChange = mock(() => {});
    const { getAllByRole } = render(
      <>
        <TestWheelPicker disabled onValueChange={disabledChange} />
        <TestWheelPicker
          readOnly
          onValueChange={readOnlyChange}
          onIndexChange={readOnlyIndexChange}
        />
      </>,
    );
    const [disabledColumn, readOnlyColumn] = getAllByRole("spinbutton");

    expect(disabledColumn).toHaveAttribute("tabindex", "-1");
    expect(disabledColumn).toHaveAttribute("aria-disabled", "true");
    expect(readOnlyColumn).toHaveAttribute("tabindex", "0");
    expect(readOnlyColumn).toHaveAttribute("aria-readonly", "true");

    fireEvent.keyDown(disabledColumn, { key: "ArrowDown" });
    fireEvent.keyDown(readOnlyColumn, { key: "ArrowDown" });
    fireEvent.touchStart(readOnlyColumn, { touches: [{ clientY: 100 }] });
    readOnlyColumn.scrollTop = 40;
    fireEvent.scroll(readOnlyColumn);
    fireEvent.touchEnd(readOnlyColumn, { touches: [] });
    act(() => jest.advanceTimersByTime(120));

    expect(disabledChange).not.toHaveBeenCalled();
    expect(readOnlyChange).not.toHaveBeenCalled();
    expect(readOnlyIndexChange).not.toHaveBeenCalled();
    expect(readOnlyColumn.scrollTop).toBe(0);
    jest.useRealTimers();
  });

  it("controlled value 변경은 callback 없이 스크롤 위치를 동기화한다", () => {
    const onValueChange = mock(() => {});
    const { getByRole, rerender } = render(
      <TestWheelPicker value="a" onValueChange={onValueChange} />,
    );
    const column = getByRole("spinbutton");

    rerender(<TestWheelPicker value="c" onValueChange={onValueChange} />);

    expect(column.scrollTop).toBe(80);
    expect(column).toHaveAttribute("aria-valuenow", "2");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("사용자가 조작 중이면 controlled value의 스크롤 위치 동기화를 건너뛴다", () => {
    jest.useFakeTimers();
    const onValueChange = mock(() => {});
    const { getByRole, rerender } = render(
      <TestWheelPicker value="a" onValueChange={onValueChange} />,
    );
    const column = getByRole("spinbutton");

    fireEvent.touchStart(column, { touches: [{ clientY: 100 }] });
    column.scrollTop = 40;
    fireEvent.scroll(column);
    rerender(<TestWheelPicker value="c" onValueChange={onValueChange} />);

    expect(column.scrollTop).toBe(40);

    fireEvent.touchEnd(column, { touches: [] });
    act(() => jest.advanceTimersByTime(120));

    expect(onValueChange).toHaveBeenCalledWith("b", { stepDelta: 1 });
    jest.useRealTimers();
  });

  it("controlled value를 smooth로 동기화할 때 실제 스크롤 전까지 선택 표시를 유지한다", () => {
    jest.useFakeTimers();
    const { getByRole, rerender } = render(
      <TestWheelPicker value="a" valueChangeBehavior="smooth" />,
    );
    const column = getByRole("spinbutton");

    rerender(<TestWheelPicker value="c" valueChangeBehavior="smooth" />);

    expect(column.scrollTop).toBe(80);
    expect(column.children[0]).toHaveAttribute("data-selected");
    expect(column.children[2]).not.toHaveAttribute("data-selected");

    act(() => jest.advanceTimersByTime(120));

    expect(column.children[0]).not.toHaveAttribute("data-selected");
    expect(column.children[2]).toHaveAttribute("data-selected");
    jest.useRealTimers();
  });
});
