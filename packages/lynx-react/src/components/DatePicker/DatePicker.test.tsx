import "@testing-library/jest-dom";
import { act, fireEvent, render } from "@lynx-js/react/testing-library";
import type { MainThread } from "@lynx-js/types";
import * as React from "@lynx-js/react";
import * as actualReactLynx from "@lynx-js/react" with { rstest: "importActual" };
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";

import type { LynxIconElementProps } from "../../types";
import { DatePicker, maxSelectionCount } from "./index";

const MockIcon = React.forwardRef<MainThread.Element, LynxIconElementProps>((props, ref) => {
  const { className, style, ...rest } = props;

  return (
    <image
      {...rest}
      {...(ref ? { "main-thread:ref": ref as React.Ref<MainThread.Element> } : {})}
      className={className}
      style={style}
    />
  );
});

MockIcon.displayName = "MockIcon";

// Keeps the Scale Feedback of ActionButtons re-rendered after a tap from calling main thread functions.
rs.mock("@lynx-js/react", () => ({
  ...actualReactLynx,
  runOnMainThread: () => () => undefined,
}));

const today = { year: 2026, month: 7, day: 30 };

function renderWheel({ rootProps, columns }: DatePicker.WheelRenderProps) {
  return (
    <view className="test-wheel" data-size={rootProps.size}>
      {columns.map((column) => (
        <view key={column.id} accessibility-label={column["accessibility-label"]} />
      ))}
    </view>
  );
}

function TestDatePicker({
  wheel = renderWheel,
  ...props
}: Partial<DatePicker.RootProps> & { wheel?: typeof renderWheel }) {
  return (
    <DatePicker.Root
      visibleRange="month"
      today={today}
      defaultViewDate={{ year: 2026, month: 7, day: 1 }}
      {...(props as Record<string, unknown>)}
    >
      <DatePicker.Header
        leftIcon={<MockIcon />}
        rightIcon={<MockIcon />}
        headerIcon={<MockIcon />}
      />
      <DatePicker.Wheel>{wheel}</DatePicker.Wheel>
      <DatePicker.Calendar />
    </DatePicker.Root>
  );
}

function getByLabel(container: HTMLElement, label: string) {
  const element = container.querySelector<HTMLElement>(`[accessibility-label="${label}"]`);
  if (!element) throw new Error(`"${label}" 요소를 찾지 못했습니다.`);
  return element;
}

function getCells(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>(".seed-date-picker-cell__root"));
}

describe("DatePicker", () => {
  it("요일 행과 월의 날짜 셀을 렌더링하고 루트에 SEED 태그를 둔다", () => {
    const { container } = render(<TestDatePicker />);

    expect(container.querySelector(".seed-date-picker__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:DatePicker",
    );

    expect(container.querySelectorAll(".seed-date-picker__weekday")).toHaveLength(7);
    expect(getCells(container)).toHaveLength(31);
    expect(container.querySelectorAll(".seed-date-picker__weekRow")).toHaveLength(5);

    expect(getByLabel(container, "2026년 7월 30일 목요일, 오늘")).toHaveClass(
      "seed-date-picker-cell__root",
    );
  });

  it("날짜를 탭하면 선택하고 선택 상태 class와 trait를 적용한다", () => {
    const onValueChange = rs.fn();
    const { container } = render(<TestDatePicker onValueChange={onValueChange} />);

    fireEvent.tap(getByLabel(container, "2026년 7월 15일 수요일"));

    expect(onValueChange).toHaveBeenCalledWith({ year: 2026, month: 7, day: 15 });
    const cell = getByLabel(container, "2026년 7월 15일 수요일");
    expect(cell).toHaveAttribute("accessibility-traits", "selected");

    expect(cell.querySelector(".seed-date-picker-cell__visual")).toHaveClass(
      "seed-date-picker-cell__visual--visual_selected",
    );
  });

  it("완료된 Range는 시작·사이·종료 날짜에 띠를 깐다", () => {
    const { container } = render(
      <TestDatePicker
        selectionMode="range"
        defaultValue={{
          start: { year: 2026, month: 7, day: 10 },
          end: { year: 2026, month: 7, day: 12 },
        }}
      />,
    );

    const bands = [10, 11, 12].map((day) =>
      getCells(container)[day - 1]?.querySelector(".seed-date-picker-cell__rangeBackground"),
    );

    expect(bands[0]).toHaveClass("seed-date-picker-cell__rangeBackground--rangeBackground_start");
    expect(bands[1]).toHaveClass("seed-date-picker-cell__rangeBackground--rangeBackground_full");
    expect(bands[2]).toHaveClass("seed-date-picker-cell__rangeBackground--rangeBackground_end");

    expect(getCells(container)[12]?.querySelector(".seed-date-picker-cell__rangeBackground")).toBe(
      null,
    );
  });

  it("다음 버튼으로 다음 달을 표시하고 날짜 줄에 진입 방향 class를 붙인다", () => {
    const { container } = render(<TestDatePicker />);

    expect(container.querySelector(".seed-date-picker__weekRow")).toHaveClass(
      "seed-date-picker__weekRow--viewEnter_none",
    );

    fireEvent.tap(getByLabel(container, "다음 달"));

    expect(getByLabel(container, "2026년 8월")).toHaveClass("seed-date-picker__headerLabel");
    expect(container.querySelectorAll(".seed-date-picker__weekRow")).toHaveLength(6);

    expect(container.querySelector(".seed-date-picker__weekRow")).toHaveClass(
      "seed-date-picker__weekRow--viewEnter_next",
    );
  });

  it("Month에서 제목을 탭하면 달력 자리에 medium Wheel을 연다", () => {
    const { container } = render(<TestDatePicker />);

    expect(container.querySelector(".test-wheel")).toBe(null);
    fireEvent.tap(getByLabel(container, "2026년 7월"));

    expect(
      container.querySelector(".seed-date-picker__wheelContainer .test-wheel"),
    ).toHaveAttribute("data-size", "medium");

    expect(getByLabel(container, "2026년 7월")).toHaveAttribute("accessibility-value", "expanded");
    expect(getByLabel(container, "다음 달")).toHaveAttribute("accessibility-traits", "disabled");

    expect(container.querySelector(".seed-date-picker__calendar")).toHaveAttribute(
      "accessibility-elements-hidden",
      "true",
    );
  });

  it("Week는 한 주의 날짜 7개를 렌더링한다", () => {
    const { container } = render(<TestDatePicker visibleRange="week" />);

    expect(getCells(container)).toHaveLength(7);
    expect(getByLabel(container, "다음 주")).toBeTruthy();
  });

  it("renderDateCellSupplement는 날짜 숫자 아래에 콘텐츠를 더한다", () => {
    const { container } = render(
      <TestDatePicker
        renderDateCellSupplement={({ date }) =>
          date.day === 15 ? <text className="price">9만</text> : null
        }
      />,
    );

    expect(container.querySelectorAll(".price")).toHaveLength(1);
    expect(getCells(container)[14]?.querySelector(".price")).toBeTruthy();
  });

  it("다른 날짜를 선택해 maxSelectionCount에 도달하면 나머지 날짜를 선택할 수 없게 표시한다", () => {
    const { container } = render(
      <TestDatePicker selectionMode="multiple" constraints={[maxSelectionCount(1)]} />,
    );

    expect(getCells(container)[11]).toHaveAttribute("accessibility-traits", "button");

    fireEvent.tap(getCells(container)[9]!);

    expect(getCells(container)[9]).toHaveAttribute("accessibility-traits", "selected");
    expect(getCells(container)[11]).toHaveAttribute("accessibility-traits", "disabled");
  });

  it("선택한 뒤 disabled로 바꾸면 모든 날짜를 비활성으로 표시한다", () => {
    const { container, rerender } = render(<TestDatePicker />);

    fireEvent.tap(getCells(container)[14]!);
    rerender(<TestDatePicker disabled />);

    expect(getCells(container)[14]).toHaveAttribute("accessibility-traits", "disabled");
    expect(getCells(container)[15]).toHaveAttribute("accessibility-traits", "disabled");
  });

  it("Wheel 열을 돌리면 열 값을 바꾸고 닫을 때 고른 월을 표시한다", () => {
    let columns: readonly DatePicker.WheelColumn[] = [];

    const { container } = render(
      <TestDatePicker
        wheel={(props) => {
          columns = props.columns;
          return renderWheel(props);
        }}
      />,
    );

    fireEvent.tap(getByLabel(container, "2026년 7월"));
    expect(columns.map((column) => column.value)).toEqual(["2026", "7"]);

    act(() => columns[1]!.onValueChange("9"));
    expect(columns.map((column) => column.value)).toEqual(["2026", "9"]);

    fireEvent.tap(getByLabel(container, "2026년 7월"));
    expect(getByLabel(container, "2026년 9월")).toHaveClass("seed-date-picker__headerLabel");
  });

  it("disabled면 날짜를 탭해도 선택하지 않는다", () => {
    const onValueChange = rs.fn();
    const { container } = render(<TestDatePicker disabled onValueChange={onValueChange} />);

    fireEvent.tap(getCells(container)[14]!);

    expect(onValueChange).not.toHaveBeenCalled();
    expect(getCells(container)[14]).toHaveAttribute("accessibility-traits", "disabled");
  });
});

describe("DatePicker render scenarios", () => {
  function renderDualThread(ui: Parameters<typeof render>[0]) {
    return render(ui, { enableMainThread: true, enableBackgroundThread: true });
  }

  function tapDay(container: HTMLElement, day: number) {
    fireEvent.tap(getCells(container)[day - 1]!);
  }

  function isSelected(container: HTMLElement, day: number) {
    return getCells(container)[day - 1]?.getAttribute("accessibility-traits") === "selected";
  }

  it("uncontrolled single 선택·이동·Wheel", async () => {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = renderDualThread(<TestDatePicker />);
    }, "mount");

    await expectRenderSnapshot(() => view.rerender(<TestDatePicker />), "rerender");

    await expectRenderSnapshot(() => tapDay(view.container, 15), "select date");
    expect(isSelected(view.container, 15)).toBe(true);

    await expectRenderSnapshot(() => tapDay(view.container, 20), "change selection");
    expect(isSelected(view.container, 15)).toBe(false);
    expect(isSelected(view.container, 20)).toBe(true);

    await expectRenderSnapshot(
      () => fireEvent.tap(getByLabel(view.container, "다음 달")),
      "next month",
    );

    expect(getByLabel(view.container, "2026년 8월")).toBeTruthy();

    await expectRenderSnapshot(
      () => fireEvent.tap(getByLabel(view.container, "2026년 8월")),
      "open wheel",
    );

    expect(view.container.querySelector(".test-wheel")).toBeTruthy();

    await expectRenderSnapshot(
      () => fireEvent.tap(getByLabel(view.container, "2026년 8월")),
      "close wheel",
    );

    expect(view.container.querySelector(".test-wheel")).toBe(null);
  });

  it("range 선택", async () => {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = renderDualThread(<TestDatePicker selectionMode="range" />);
    }, "mount");

    await expectRenderSnapshot(() => tapDay(view.container, 10), "select start");
    await expectRenderSnapshot(() => tapDay(view.container, 12), "select end");

    expect(
      getCells(view.container)[10]?.querySelector(".seed-date-picker-cell__rangeBackground"),
    ).toHaveClass("seed-date-picker-cell__rangeBackground--rangeBackground_full");
  });

  it("multiple 선택", async () => {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = renderDualThread(<TestDatePicker selectionMode="multiple" />);
    }, "mount");

    await expectRenderSnapshot(() => tapDay(view.container, 10), "select first");
    await expectRenderSnapshot(() => tapDay(view.container, 12), "select second");
    await expectRenderSnapshot(() => tapDay(view.container, 10), "deselect first");

    expect(isSelected(view.container, 10)).toBe(false);
    expect(isSelected(view.container, 12)).toBe(true);
  });

  it("multiple 선택이 maxSelectionCount에 도달", async () => {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = renderDualThread(
        <TestDatePicker selectionMode="multiple" constraints={[maxSelectionCount(1)]} />,
      );
    }, "mount");

    await expectRenderSnapshot(() => tapDay(view.container, 10), "reach limit");
    expect(getCells(view.container)[11]).toHaveAttribute("accessibility-traits", "disabled");
  });

  it("controlled 선택", async () => {
    function ControlledDatePicker() {
      const [value, setValue] = React.useState<DatePicker.RootProps["value"]>(undefined);

      return (
        <TestDatePicker
          value={value}
          onValueChange={(next: DatePicker.RootProps["value"]) => setValue(next)}
        />
      );
    }

    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = renderDualThread(<ControlledDatePicker />);
    }, "mount");

    await expectRenderSnapshot(() => tapDay(view.container, 15), "select date");
    expect(isSelected(view.container, 15)).toBe(true);
  });

  it("disabled 상태의 탭", async () => {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = renderDualThread(<TestDatePicker disabled />);
    }, "mount");

    await expectRenderSnapshot(() => tapDay(view.container, 15), "tap disabled date");
    expect(isSelected(view.container, 15)).toBe(false);
  });
});
