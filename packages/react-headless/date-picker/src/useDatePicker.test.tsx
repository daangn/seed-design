import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, mock } from "bun:test";
import {
  dateOnOrAfter,
  excludeDates,
  maxSelectionCount,
  rangeDayCountAtLeast,
  rangeDayCountAtMost,
} from "./index";
import { useDatePicker } from "./useDatePicker";
import type {
  DatePickerCell,
  DatePickerConstraintContext,
  DatePickerDate,
  UseDatePickerProps,
} from "./types";

const today = { year: 2026, month: 7, day: 30 };
const yearRange = { start: 2025, end: 2027 };

function renderDatePicker(props: UseDatePickerProps = {}) {
  return renderHook((currentProps: UseDatePickerProps) => useDatePicker(currentProps), {
    initialProps: {
      today,
      yearRange,
      defaultViewDate: { year: 2026, month: 7, day: 1 },
      ...props,
    } as UseDatePickerProps,
  });
}

function getCell(result: ReturnType<typeof renderDatePicker>["result"], day: number) {
  const cell = result.current.months
    .flatMap((month) => month.weeks)
    .flatMap((week) => week.cells)
    .find((candidate): candidate is DatePickerCell => candidate?.date.day === day);

  if (!cell) throw new Error(`${day}일 셀을 찾지 못했습니다.`);
  return cell;
}

function clickCell(cell: DatePickerCell) {
  cell.buttonProps.onClick?.({ defaultPrevented: false } as React.MouseEvent<HTMLButtonElement>);
}

describe("useDatePicker", () => {
  it("locale의 표기와 월의 실제 주 수를 사용한다", () => {
    const ko = renderDatePicker({ locale: "ko-KR" });
    const en = renderDatePicker({ locale: "en-US" });

    expect(ko.result.current.weekdayLabels[0]?.long).toBe("일요일");
    expect(en.result.current.weekdayLabels[0]?.long).toBe("Sunday");
    expect(ko.result.current.wheel.yearOptions[1]?.label).toBe("2026년");
    expect(en.result.current.wheel.yearOptions[1]?.label).toBe("2026");
    expect(ko.result.current.months[0]?.weeks).toHaveLength(5);
  });

  it.each([
    ["en-GB", "Sunday", "Monday"],
    ["de-DE", "Sonntag", "Montag"],
    ["fr-FR", "dimanche", "lundi"],
  ])(
    "%s에서 weekStartsOn을 생략하면 일요일, 1을 넘기면 월요일로 시작한다",
    (locale, sunday, monday) => {
      const omitted = renderDatePicker({ locale });
      const mondayFirst = renderDatePicker({ locale, weekStartsOn: 1 });

      expect(omitted.result.current.weekdayLabels[0]?.long).toBe(sunday);
      expect(omitted.result.current.months[0]?.weeks[0]?.key).toBe("2026-06-28");
      expect(mondayFirst.result.current.weekdayLabels[0]?.long).toBe(monday);
      expect(mondayFirst.result.current.months[0]?.weeks[0]?.key).toBe("2026-06-29");
    },
  );

  it("single 모드에서 날짜를 선택한다", () => {
    const onValueChange = mock(() => {});
    const { result } = renderDatePicker({ onValueChange });

    act(() => clickCell(getCell(result, 15)));

    expect(result.current.value).toEqual({ year: 2026, month: 7, day: 15 });
    expect(onValueChange).toHaveBeenCalledWith({ year: 2026, month: 7, day: 15 });
    expect(getCell(result, 15).cellProps["aria-selected"]).toBe("true");
  });

  it("range 모드에서 시작일과 종료일을 순서대로 선택한다", () => {
    const { result } = renderDatePicker({ selectionMode: "range" });

    act(() => clickCell(getCell(result, 10)));
    expect(result.current.value).toEqual({ start: { year: 2026, month: 7, day: 10 } });
    expect(getCell(result, 10).cellProps).toHaveProperty("data-range-complete", undefined);

    act(() => clickCell(getCell(result, 13)));

    expect(result.current.value).toEqual({
      start: { year: 2026, month: 7, day: 10 },
      end: { year: 2026, month: 7, day: 13 },
    });

    expect(getCell(result, 11).isInRange).toBe(true);
    expect(getCell(result, 10).cellProps).toHaveProperty("data-range-complete", "");
    expect(getCell(result, 13).cellProps).toHaveProperty("data-range-complete", "");
  });

  it("최소 1일 Range는 같은 날짜를 체크인·체크아웃으로 선택할 수 있다", () => {
    const { result } = renderDatePicker({
      selectionMode: "range",
      constraints: [rangeDayCountAtLeast(1)],
    });

    act(() => clickCell(getCell(result, 10)));
    act(() => clickCell(getCell(result, 10)));

    expect(result.current.value).toEqual({
      start: { year: 2026, month: 7, day: 10 },
      end: { year: 2026, month: 7, day: 10 },
    });
  });

  it("multiple 모드에서 값을 날짜순으로 정렬하고 선택 해제를 허용한다", () => {
    const { result } = renderDatePicker({ selectionMode: "multiple" });

    act(() => clickCell(getCell(result, 20)));
    act(() => clickCell(getCell(result, 10)));

    expect(result.current.value).toEqual([
      { year: 2026, month: 7, day: 10 },
      { year: 2026, month: 7, day: 20 },
    ]);

    act(() => clickCell(getCell(result, 20)));
    expect(result.current.value).toEqual([{ year: 2026, month: 7, day: 10 }]);
  });

  it("constraint에 실패한 날짜는 포커스할 수 있지만 선택할 수 없다", () => {
    const onValueChange = mock(() => {});

    const { result } = renderDatePicker({
      constraints: [dateOnOrAfter({ year: 2026, month: 7, day: 10 })],
      onValueChange,
    });

    const unavailable = getCell(result, 9);

    expect(unavailable.buttonProps.disabled).toBe(false);
    expect(unavailable.buttonProps["aria-disabled"]).toBe("true");

    act(() => clickCell(unavailable));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("range helper는 숙박일 수와 제외일을 전체 구간에 적용한다", () => {
    const { result } = renderDatePicker({
      selectionMode: "range",
      defaultValue: { start: { year: 2026, month: 7, day: 10 } },
      constraints: [
        rangeDayCountAtLeast(2),
        rangeDayCountAtMost(5),
        excludeDates((date) => date.day === 12),
      ],
    });

    expect(getCell(result, 10).isUnavailable).toBe(true);
    expect(getCell(result, 11).isUnavailable).toBe(false);
    expect(getCell(result, 12).isUnavailable).toBe(true);
    expect(getCell(result, 13).isUnavailable).toBe(true);
    expect(getCell(result, 15).isUnavailable).toBe(true);
  });

  it("완료된 range 이후에는 이전 시작일의 제약 없이 새 range를 시작한다", () => {
    const { result } = renderDatePicker({
      selectionMode: "range",
      constraints: [rangeDayCountAtMost(5)],
    });

    act(() => clickCell(getCell(result, 10)));
    act(() => clickCell(getCell(result, 13)));

    expect(getCell(result, 15).isUnavailable).toBe(false);
    act(() => clickCell(getCell(result, 15)));
    expect(result.current.value).toEqual({ start: { year: 2026, month: 7, day: 15 } });
  });

  it("읽기 전용 Range 시작일을 유지하고 종료일만 변경한다", () => {
    const onValueChange = mock(() => {});

    const { result } = renderDatePicker({
      selectionMode: "range",
      rangeStartReadOnly: true,
      defaultValue: {
        start: { year: 2026, month: 7, day: 7 },
        end: { year: 2026, month: 7, day: 9 },
      },
      onValueChange,
    });

    expect(getCell(result, 7).isRangeStartReadOnly).toBe(true);
    expect(getCell(result, 7).isUnavailable).toBe(false);
    expect(getCell(result, 6).isUnavailable).toBe(true);

    act(() => clickCell(getCell(result, 7)));
    expect(onValueChange).not.toHaveBeenCalled();

    act(() => clickCell(getCell(result, 12)));

    expect(result.current.value).toEqual({
      start: { year: 2026, month: 7, day: 7 },
      end: { year: 2026, month: 7, day: 12 },
    });

    expect(onValueChange).toHaveBeenCalledWith({
      start: { year: 2026, month: 7, day: 7 },
      end: { year: 2026, month: 7, day: 12 },
    });
  });

  it("읽기 전용 Range 시작일은 constraint보다 우선하고 완료 후에도 context에 유지된다", () => {
    const contexts: Array<DatePickerConstraintContext> = [];

    const { result } = renderDatePicker({
      selectionMode: "range",
      rangeStartReadOnly: true,
      defaultValue: {
        start: { year: 2026, month: 7, day: 7 },
        end: { year: 2026, month: 7, day: 9 },
      },
      constraints: [
        (date, context) => {
          if (date.day === 12) contexts.push(context);
          return date.day !== 7;
        },
      ],
    });

    expect(getCell(result, 7).isUnavailable).toBe(false);
    expect(getCell(result, 12).isUnavailable).toBe(false);
    expect(contexts.at(-1)?.rangeStart).toEqual({ year: 2026, month: 7, day: 7 });
  });

  it("읽기 전용 Range 시작일은 포커스와 키보드 탐색을 허용하지만 선택은 막는다", () => {
    const onValueChange = mock(() => {});

    const { result } = renderDatePicker({
      selectionMode: "range",
      rangeStartReadOnly: true,
      defaultValue: { start: { year: 2026, month: 7, day: 7 } },
      onValueChange,
    });

    const start = getCell(result, 7);

    expect(start.buttonProps["aria-disabled"]).toBe("true");
    expect(start.buttonProps.disabled).toBe(false);
    expect(start.buttonProps["aria-label"]).toContain("읽기 전용 시작일");

    act(() => {
      start.buttonProps.onKeyDown?.({
        key: "Enter",
        shiftKey: false,
        defaultPrevented: false,
        nativeEvent: { isComposing: false },
        preventDefault: () => {},
      } as React.KeyboardEvent<HTMLButtonElement>);
    });

    expect(onValueChange).not.toHaveBeenCalled();

    act(() => {
      start.buttonProps.onKeyDown?.({
        key: "ArrowRight",
        shiftKey: false,
        defaultPrevented: false,
        nativeEvent: { isComposing: false },
        preventDefault: () => {},
      } as React.KeyboardEvent<HTMLButtonElement>);
    });

    expect(result.current.focusedDate).toEqual({ year: 2026, month: 7, day: 8 });
  });

  it("rangeStartReadOnly에는 초기 Range 값이 필요하다", () => {
    expect(() =>
      renderDatePicker({
        selectionMode: "range",
        rangeStartReadOnly: true,
      } as UseDatePickerProps),
    ).toThrow("value 또는 defaultValue가 필요합니다");
  });

  it("maxSelectionCount에 도달해도 기존 날짜는 선택 해제할 수 있다", () => {
    const { result } = renderDatePicker({
      selectionMode: "multiple",
      defaultValue: [{ year: 2026, month: 7, day: 10 }],
      constraints: [maxSelectionCount(1)],
    });

    expect(getCell(result, 11).isUnavailable).toBe(true);
    expect(getCell(result, 10).isUnavailable).toBe(false);

    act(() => clickCell(getCell(result, 10)));
    expect(result.current.value).toEqual([]);
  });

  it("키보드 탐색은 roving tabindex와 현재 표시 범위를 함께 갱신한다", () => {
    const { result } = renderDatePicker({
      defaultViewDate: { year: 2026, month: 7, day: 1 },
    });

    const julyFirst = getCell(result, 1);

    act(() => {
      julyFirst.buttonProps.onFocus?.({} as React.FocusEvent<HTMLButtonElement>);
    });

    expect(getCell(result, 1).buttonProps.tabIndex).toBe(0);

    act(() => {
      getCell(result, 1).buttonProps.onKeyDown?.({
        key: "ArrowLeft",
        shiftKey: false,
        defaultPrevented: false,
        nativeEvent: { isComposing: false },
        preventDefault: () => {},
      } as React.KeyboardEvent<HTMLButtonElement>);
    });

    expect(result.current.focusedDate).toEqual({ year: 2026, month: 6, day: 30 });
    expect(result.current.viewDate).toEqual({ year: 2026, month: 6, day: 1 });
  });

  it("Continuous 키보드 탐색은 월 경계를 넘으면 표시 기준 월도 갱신한다", () => {
    const { result } = renderDatePicker({
      visibleRange: "continuous",
      yearRange: { start: 2026, end: 2027 },
      defaultViewDate: { year: 2026, month: 1, day: 1 },
    });

    const januaryLastDay = result.current.months
      .flatMap((month) => month.weeks)
      .flatMap((week) => week.cells)
      .find(
        (cell): cell is DatePickerCell =>
          cell?.date.year === 2026 && cell.date.month === 1 && cell.date.day === 31,
      );

    expect(januaryLastDay).toBeDefined();

    act(() => {
      januaryLastDay?.buttonProps.onKeyDown?.({
        key: "ArrowRight",
        shiftKey: false,
        defaultPrevented: false,
        nativeEvent: { isComposing: false },
        preventDefault: () => {},
      } as React.KeyboardEvent<HTMLButtonElement>);
    });

    expect(result.current.focusedDate).toEqual({ year: 2026, month: 2, day: 1 });
    expect(result.current.viewDate).toEqual({ year: 2026, month: 2, day: 1 });
  });

  it("twoMonths는 두 달을 렌더링하지만 이전·다음 버튼은 한 달씩 이동한다", () => {
    const { result } = renderDatePicker({ visibleRange: "twoMonths" });

    expect(result.current.months.map((month) => month.date.month)).toEqual([7, 8]);
    act(() => result.current.nextButtonProps.onClick());
    expect(result.current.viewDate).toEqual({ year: 2026, month: 8, day: 1 });
  });

  it("Wheel Picker에서 고른 연도와 월은 닫을 때 표시 날짜에 반영한다", () => {
    const onViewDateChange = mock(() => {});
    const { result } = renderDatePicker({ onViewDateChange });

    act(() => result.current.monthYearButtonProps.onClick());
    act(() => result.current.wheel.onMonthValueChange("8"));

    expect(result.current.isWheelOpen).toBe(true);
    expect(result.current.wheel.monthValue).toBe("8");
    expect(result.current.viewDate).toEqual({ year: 2026, month: 7, day: 1 });
    expect(result.current.months[0]?.weeks).toHaveLength(5);
    expect(onViewDateChange).not.toHaveBeenCalled();
    expect(result.current.nextButtonProps.disabled).toBe(true);

    act(() => result.current.nextButtonProps.onClick());
    expect(result.current.viewDate).toEqual({ year: 2026, month: 7, day: 1 });

    act(() => result.current.monthYearButtonProps.onClick());

    expect(result.current.isWheelOpen).toBe(false);
    expect(result.current.viewDate).toEqual({ year: 2026, month: 8, day: 1 });
    expect(result.current.months[0]?.weeks).toHaveLength(6);
    expect(onViewDateChange).toHaveBeenCalledWith({ year: 2026, month: 8, day: 1 });
  });

  it("Week에서 closeWheel은 고른 월을 반영하고 닫힌 상태에서는 표시 날짜를 바꾸지 않는다", () => {
    const onViewDateChange = mock(() => {});
    const { result } = renderDatePicker({ visibleRange: "week", onViewDateChange });
    const initialViewDate = result.current.viewDate;

    act(() => result.current.closeWheel());
    expect(result.current.viewDate).toEqual(initialViewDate);
    expect(onViewDateChange).not.toHaveBeenCalled();

    act(() => result.current.monthYearButtonProps.onClick());
    act(() => result.current.wheel.onMonthValueChange("9"));
    act(() => result.current.closeWheel());

    expect(result.current.isWheelOpen).toBe(false);

    expect(result.current.months[0]?.weeks[0]?.cells.some((cell) => cell?.date.month === 9)).toBe(
      true,
    );

    expect(onViewDateChange).toHaveBeenCalledTimes(1);
  });

  it("Week가 두 달에 걸치면 다음 달을 제목과 Wheel Picker의 기준 월로 사용한다", () => {
    const onViewDateChange = mock(() => {});
    const { result } = renderDatePicker({ visibleRange: "week", onViewDateChange });

    act(() => result.current.monthYearButtonProps.onClick());
    expect(result.current.wheel.monthValue).toBe("7");
    act(() => result.current.closeWheel());
    expect(result.current.viewDate).toEqual({ year: 2026, month: 6, day: 28 });
    expect(onViewDateChange).not.toHaveBeenCalled();

    act(() => result.current.monthYearButtonProps.onClick());
    act(() => result.current.wheel.onYearValueChange("2025"));
    act(() => result.current.wheel.onMonthValueChange("1"));
    act(() => result.current.closeWheel());

    expect(result.current.viewDate).toEqual({ year: 2024, month: 12, day: 29 });
    expect(result.current.headerLabel).toBe("2025년 1월");
    expect(result.current.months[0]?.label).toBe("2025년 1월");
    expect(result.current.focusedDate).toEqual({ year: 2025, month: 1, day: 1 });

    act(() => result.current.monthYearButtonProps.onClick());
    expect(result.current.wheel.yearValue).toBe("2025");
    expect(result.current.wheel.monthValue).toBe("1");
  });

  it("Week에서 연도를 바꿨다가 원래 연·월로 되돌려 닫으면 표시 주를 유지한다", () => {
    const onViewDateChange = mock(() => {});

    const { result } = renderDatePicker({
      visibleRange: "week",
      defaultViewDate: { year: 2026, month: 7, day: 15 },
      onViewDateChange,
    });

    expect(result.current.viewDate).toEqual({ year: 2026, month: 7, day: 12 });

    act(() => result.current.monthYearButtonProps.onClick());
    act(() => result.current.wheel.onYearValueChange("2027"));
    act(() => result.current.wheel.onYearValueChange("2026"));
    act(() => result.current.closeWheel());

    expect(result.current.viewDate).toEqual({ year: 2026, month: 7, day: 12 });
    expect(onViewDateChange).not.toHaveBeenCalled();
  });

  it("Two Weeks는 시작 주부터 2주를 표시하고 2주씩 이동한다", () => {
    const { result } = renderDatePicker({ visibleRange: "twoWeeks" });

    expect(result.current.viewDate).toEqual({ year: 2026, month: 6, day: 28 });

    expect(result.current.months[0]?.weeks.map((week) => week.key)).toEqual([
      "2026-06-28",
      "2026-07-05",
    ]);

    expect(result.current.headerLabel).toBe("2026년 7월");
    expect(result.current.nextButtonProps["aria-label"]).toBe("다음 2주");

    act(() => result.current.nextButtonProps.onClick());

    expect(result.current.viewDate).toEqual({ year: 2026, month: 7, day: 12 });
    expect(result.current.headerLabel).toBe("2026년 7월");

    const preventDefault = () => {};

    act(() =>
      getCell(result, 13).buttonProps.onKeyDown?.({
        key: "PageDown",
        shiftKey: false,
        defaultPrevented: false,
        nativeEvent: { isComposing: false },
        preventDefault,
      } as unknown as React.KeyboardEvent<HTMLButtonElement>),
    );

    expect(result.current.focusedDate).toEqual({ year: 2026, month: 7, day: 27 });
    expect(result.current.viewDate).toEqual({ year: 2026, month: 7, day: 26 });
  });

  it("Two Weeks는 첫 줄의 가운데 날짜가 속한 월을 제목으로 쓰고, 그 월이 범위 밖이면 범위 안쪽 월을 쓴다", () => {
    // 7/26–8/1: the middle date 7/29 is in July. In the same week, Week uses the end date's month (August).
    const julyMajority = renderDatePicker({
      visibleRange: "twoWeeks",
      defaultViewDate: { year: 2026, month: 7, day: 30 },
    });

    expect(julyMajority.result.current.headerLabel).toBe("2026년 7월");

    // 3/29–4/4: the middle date 4/1 is in April.
    const aprilMajority = renderDatePicker({
      visibleRange: "twoWeeks",
      defaultViewDate: { year: 2026, month: 4, day: 2 },
    });

    expect(aprilMajority.result.current.headerLabel).toBe("2026년 4월");

    // 2025/12/28–2026/1/3: the middle date 12/31 is outside yearRange, so January is used.
    const outOfRange = renderDatePicker({
      visibleRange: "twoWeeks",
      yearRange: { start: 2026, end: 2026 },
      defaultViewDate: { year: 2026, month: 1, day: 1 },
    });

    expect(outOfRange.result.current.headerLabel).toBe("2026년 1월");
  });

  it("Week의 다음 달이 이동 가능한 월 범위 밖이면 이전 달을 기준 월로 사용한다", () => {
    const { result } = renderDatePicker({
      visibleRange: "week",
      defaultViewDate: { year: 2027, month: 12, day: 31 },
    });

    expect(result.current.headerLabel).toBe("2027년 12월");
  });

  it("yearRange 밖으로 이어지는 Week와 Two Months의 날짜는 선택할 수 없다", () => {
    const week = renderDatePicker({
      visibleRange: "week",
      yearRange: { start: 2026, end: 2026 },
      defaultViewDate: { year: 2026, month: 12, day: 31 },
    });

    const nextYearCell = week.result.current.months[0]?.weeks[0]?.cells.find(
      (cell) => cell?.date.year === 2027,
    );

    expect(nextYearCell?.isUnavailable).toBe(true);
    expect(nextYearCell?.buttonProps["aria-disabled"]).toBe("true");

    const twoMonths = renderDatePicker({
      visibleRange: "twoMonths",
      yearRange: { start: 2026, end: 2026 },
      defaultViewDate: { year: 2026, month: 12, day: 1 },
    });

    expect(
      twoMonths.result.current.months[1]?.weeks
        .flatMap((weekRow) => weekRow.cells)
        .filter((cell) => cell !== null)
        .every((cell) => cell.isUnavailable),
    ).toBe(true);
  });

  it("외부에서 viewDate가 바뀌면 표시 범위 안에 roving focus를 복구한다", () => {
    const { result, rerender } = renderDatePicker({
      viewDate: { year: 2026, month: 7, day: 1 },
    });

    rerender({
      today,
      yearRange,
      viewDate: { year: 2026, month: 8, day: 1 },
    });

    expect(result.current.focusedDate).toEqual({ year: 2026, month: 8, day: 1 });
    expect(getCell(result, 1).buttonProps.tabIndex).toBe(0);
  });

  it("동등한 객체 props로 다시 렌더링해도 view 상태와 action identity를 유지한다", () => {
    const viewDate = { year: 2026, month: 7, day: 1 };
    const { result, rerender } = renderDatePicker({ viewDate });
    const actions = result.current.actions;

    rerender({
      today: { ...today },
      yearRange: { ...yearRange },
      viewDate: { ...viewDate },
    });

    expect(result.current.viewDate).toEqual(viewDate);
    expect(result.current.actions).toBe(actions);
  });

  it("navigateToDate는 표시 범위와 roving focus 대상을 함께 갱신한다", () => {
    const { result } = renderDatePicker();

    act(() => {
      result.current.actions.navigateToDate({ year: 2026, month: 8, day: 15 });
    });

    expect(result.current.viewDate).toEqual({ year: 2026, month: 8, day: 1 });
    expect(result.current.focusedDate).toEqual({ year: 2026, month: 8, day: 15 });
    expect(getCell(result, 15).buttonProps.tabIndex).toBe(0);
  });

  it("날짜 이동 action은 yearRange 밖의 날짜를 거부한다", () => {
    const { result } = renderDatePicker();

    expect(() => result.current.actions.navigateToDate({ year: 2028, month: 1, day: 1 })).toThrow(
      "actions.navigateToDate(date).year",
    );

    expect(() => result.current.actions.focusDate({ year: 2024, month: 1, day: 1 })).toThrow(
      "actions.focusDate(date).year",
    );
  });

  it("Continuous는 monthRange의 양끝 월만 렌더링한다", () => {
    const { result } = renderDatePicker({
      visibleRange: "continuous",
      yearRange: { start: 2026, end: 2027 },
      monthRange: {
        start: { year: 2026, month: 12 },
        end: { year: 2027, month: 1 },
      },
      defaultViewDate: { year: 2026, month: 12, day: 1 },
    });

    expect(result.current.months.map((month) => month.date)).toEqual([
      { year: 2026, month: 12, day: 1 },
      { year: 2027, month: 1, day: 1 },
    ]);
  });

  it("Continuous의 monthRange가 좁아지면 비제어 view와 focus를 경계로 보정한다", () => {
    const { result, rerender } = renderDatePicker({
      visibleRange: "continuous",
      monthRange: {
        start: { year: 2026, month: 7 },
        end: { year: 2026, month: 12 },
      },
    });

    rerender({
      today,
      yearRange,
      visibleRange: "continuous",
      monthRange: {
        start: { year: 2026, month: 9 },
        end: { year: 2026, month: 10 },
      },
    });

    expect(result.current.viewDate).toEqual({ year: 2026, month: 9, day: 1 });
    expect(result.current.focusedDate).toEqual({ year: 2026, month: 9, day: 1 });
  });

  it("Continuous의 이동과 action은 monthRange 경계를 넘지 않는다", () => {
    const { result } = renderDatePicker({
      visibleRange: "continuous",
      monthRange: {
        start: { year: 2026, month: 7 },
        end: { year: 2026, month: 8 },
      },
    });

    expect(() => result.current.actions.navigateToDate({ year: 2026, month: 9, day: 1 })).toThrow(
      "monthRange 안의 날짜",
    );

    const augustLastDay = result.current.months
      .flatMap((month) => month.weeks)
      .flatMap((week) => week.cells)
      .find(
        (cell): cell is DatePickerCell =>
          cell?.date.year === 2026 && cell.date.month === 8 && cell.date.day === 31,
      );

    expect(augustLastDay).toBeDefined();

    act(() => {
      augustLastDay?.buttonProps.onKeyDown?.({
        key: "ArrowRight",
        shiftKey: false,
        defaultPrevented: false,
        nativeEvent: { isComposing: false },
        preventDefault: () => {},
      } as React.KeyboardEvent<HTMLButtonElement>);
    });

    expect(result.current.focusedDate).toEqual({ year: 2026, month: 8, day: 31 });
    expect(result.current.viewDate).toEqual({ year: 2026, month: 8, day: 1 });
  });

  it("Continuous는 현재 월의 라벨이 고정 요일 행 아래에 오도록 스크롤한다", () => {
    const { result } = renderDatePicker({
      visibleRange: "continuous",
      yearRange: { start: 2026, end: 2027 },
    });

    const scrollElement = document.createElement("div");
    Object.defineProperty(scrollElement, "clientHeight", { value: 420 });

    act(() => result.current.refs.continuousScroll(scrollElement));

    const currentMonth = result.current.months.find(
      (month) => month.date.year === 2026 && month.date.month === 7,
    );

    expect(currentMonth).toBeDefined();
    expect(currentMonth?.offset).toBe(scrollElement.scrollTop);
  });

  it("Continuous 스크롤로 월이 바뀌면 roving focus를 새 월로 옮긴다", () => {
    const previousRequestAnimationFrame = window.requestAnimationFrame;

    window.requestAnimationFrame = (callback) => {
      callback(0);
      return 1;
    };

    try {
      const { result } = renderDatePicker({
        visibleRange: "continuous",
        yearRange: { start: 2026, end: 2027 },
      });

      const scrollElement = document.createElement("div");
      Object.defineProperty(scrollElement, "clientHeight", { value: 420 });
      act(() => result.current.refs.continuousScroll(scrollElement));

      const august = result.current.months.find(
        (month) => month.date.year === 2026 && month.date.month === 8,
      );

      scrollElement.scrollTop = august?.offset ?? 0;
      act(() => result.current.continuousScrollProps.onPointerDown());

      act(() =>
        result.current.continuousScrollProps.onScroll({
          currentTarget: scrollElement,
        } as React.UIEvent<HTMLDivElement>),
      );

      expect(result.current.viewDate).toEqual({ year: 2026, month: 8, day: 1 });
      expect(result.current.focusedDate).toEqual({ year: 2026, month: 8, day: 1 });

      const tabStops = result.current.months
        .flatMap((month) => month.weeks)
        .flatMap((week) => week.cells)
        .filter((cell) => cell?.buttonProps.tabIndex === 0);

      expect(tabStops).toHaveLength(1);
      expect(tabStops[0]?.date).toEqual({ year: 2026, month: 8, day: 1 });
    } finally {
      window.requestAnimationFrame = previousRequestAnimationFrame;
    }
  });

  it("Continuous 같은 월 안의 사용자 스크롤은 높이 측정 후에도 유지한다", () => {
    const previousRequestAnimationFrame = window.requestAnimationFrame;

    window.requestAnimationFrame = (callback) => {
      callback(0);
      return 1;
    };

    try {
      const { result } = renderDatePicker({
        visibleRange: "continuous",
        yearRange: { start: 2026, end: 2027 },
      });

      const scrollElement = document.createElement("div");
      Object.defineProperty(scrollElement, "clientHeight", { value: 420 });
      act(() => result.current.refs.continuousScroll(scrollElement));

      const currentMonth = result.current.months.find(
        (month) => month.date.year === 2026 && month.date.month === 7,
      );

      const userScrollTop = (currentMonth?.offset ?? 0) + 20;
      scrollElement.scrollTop = userScrollTop;
      act(() => result.current.continuousScrollProps.onPointerDown());

      act(() =>
        result.current.continuousScrollProps.onScroll({
          currentTarget: scrollElement,
        } as React.UIEvent<HTMLDivElement>),
      );

      const precedingMonth = result.current.months.find(
        (month) => month.date.year === 2026 && month.date.month === 6,
      );

      const measuredElement = document.createElement("div");

      measuredElement.getBoundingClientRect = () =>
        ({
          width: 358,
          height: 400,
          top: 0,
          right: 358,
          bottom: 400,
          left: 0,
          x: 0,
          y: 0,
          toJSON: () => {},
        }) satisfies DOMRect;

      act(() => result.current.refs.continuousMonth(precedingMonth?.key ?? "")(measuredElement));

      expect(scrollElement.scrollTop).toBe(userScrollTop);
      act(() => result.current.refs.continuousMonth(precedingMonth?.key ?? "")(null));
    } finally {
      window.requestAnimationFrame = previousRequestAnimationFrame;
    }
  });

  it("Continuous 초기 정렬은 월 높이 측정 중 발생한 스크롤 이벤트에도 현재 월을 유지한다", () => {
    const previousRequestAnimationFrame = window.requestAnimationFrame;

    window.requestAnimationFrame = (callback) => {
      callback(0);
      return 1;
    };

    try {
      const { result } = renderDatePicker({
        visibleRange: "continuous",
        yearRange: { start: 2026, end: 2027 },
      });

      const scrollElement = document.createElement("div");
      Object.defineProperty(scrollElement, "clientHeight", { value: 420 });
      act(() => result.current.refs.continuousScroll(scrollElement));

      const precedingMonth = result.current.months.find(
        (month) => month.date.year === 2026 && month.date.month === 6,
      );

      const measuredElement = document.createElement("div");

      measuredElement.getBoundingClientRect = () =>
        ({
          width: 358,
          height: 400,
          top: 0,
          right: 358,
          bottom: 400,
          left: 0,
          x: 0,
          y: 0,
          toJSON: () => {},
        }) satisfies DOMRect;

      act(() => result.current.refs.continuousMonth(precedingMonth?.key ?? "")(measuredElement));

      act(() =>
        result.current.continuousScrollProps.onScroll({
          currentTarget: scrollElement,
        } as React.UIEvent<HTMLDivElement>),
      );

      expect(result.current.viewDate).toEqual({ year: 2026, month: 7, day: 1 });

      expect(
        result.current.months.find((month) => month.date.year === 2026 && month.date.month === 7)
          ?.offset,
      ).toBe(scrollElement.scrollTop);

      act(() => result.current.refs.continuousMonth(precedingMonth?.key ?? "")(null));
    } finally {
      window.requestAnimationFrame = previousRequestAnimationFrame;
    }
  });

  it("Continuous는 렌더링된 월의 실제 콘텐츠 높이로 가상 스크롤 크기를 갱신한다", () => {
    const { result } = renderDatePicker({
      visibleRange: "continuous",
      yearRange: { start: 2026, end: 2027 },
    });

    const measuredMonth = result.current.months[0];
    const element = document.createElement("div");

    element.getBoundingClientRect = () =>
      ({
        width: 358,
        height: 400,
        top: 0,
        right: 358,
        bottom: 400,
        left: 0,
        x: 0,
        y: 0,
        toJSON: () => {},
      }) satisfies DOMRect;

    act(() => result.current.refs.continuousMonth(measuredMonth?.key ?? "")(element));

    expect(result.current.months.find((month) => month.key === measuredMonth?.key)?.height).toBe(
      400,
    );

    act(() => result.current.refs.continuousMonth(measuredMonth?.key ?? "")(null));
  });

  it("유효하지 않은 monthRange와 범위 밖 값을 거부한다", () => {
    expect(() =>
      renderDatePicker({
        visibleRange: "continuous",
        monthRange: {
          start: { year: 2026, month: 13 },
          end: { year: 2027, month: 1 },
        },
      }),
    ).toThrow("1부터 12 사이의 month");

    expect(() =>
      renderDatePicker({
        visibleRange: "continuous",
        monthRange: {
          start: { year: 2027, month: 1 },
          end: { year: 2026, month: 12 },
        },
      }),
    ).toThrow("monthRange.start는 monthRange.end보다 늦을 수 없습니다");

    expect(() =>
      renderDatePicker({
        visibleRange: "continuous",
        yearRange: { start: 2026, end: 2026 },
        monthRange: {
          start: { year: 2026, month: 12 },
          end: { year: 2027, month: 1 },
        },
      }),
    ).toThrow("monthRange는 yearRange 안에 있어야 합니다");

    expect(() =>
      renderDatePicker({
        visibleRange: "continuous",
        monthRange: {
          start: { year: 2026, month: 7 },
          end: { year: 2026, month: 8 },
        },
        value: { year: 2026, month: 9, day: 1 },
      }),
    ).toThrow("monthRange 안의 날짜");
  });

  it("Two Weeks에서 Wheel로 고른 월을 제목과 Wheel이 유지한다", () => {
    const { result } = renderDatePicker({ visibleRange: "twoWeeks" });

    act(() => result.current.monthYearButtonProps.onClick());
    act(() => result.current.wheel.onMonthValueChange("8"));
    act(() => result.current.monthYearButtonProps.onClick());

    expect(result.current.headerLabel).toBe("2026년 8월");
    act(() => result.current.monthYearButtonProps.onClick());
    expect(result.current.wheel.monthValue).toBe("8");
  });

  it("Wheel을 연 동안 navigateToDate로 이동하면 값을 바꾸지 않고 닫아도 이동을 유지한다", () => {
    const { result } = renderDatePicker();

    act(() => result.current.monthYearButtonProps.onClick());
    act(() => result.current.actions.navigateToDate({ year: 2026, month: 8, day: 20 }));
    act(() => result.current.monthYearButtonProps.onClick());

    expect(result.current.viewDate).toEqual({ year: 2026, month: 8, day: 1 });
  });

  it("Week에서 내보낸 범위 첫 주의 시작일을 제어 viewDate로 다시 받을 수 있다", () => {
    const onViewDateChange = mock((_viewDate: DatePickerDate) => {});

    const { result } = renderDatePicker({
      visibleRange: "week",
      defaultViewDate: { year: 2025, month: 1, day: 6 },
      onViewDateChange,
    });

    act(() => result.current.previousButtonProps.onClick());
    const exported = onViewDateChange.mock.calls[0]?.[0];
    expect(exported).toEqual({ year: 2024, month: 12, day: 29 });
    expect(result.current.previousButtonProps.disabled).toBe(true);

    expect(() =>
      renderDatePicker({ visibleRange: "week", viewDate: exported, onViewDateChange }),
    ).not.toThrow();
  });

  it("weekStartsOn이 바뀌면 그리드와 이동 경계가 같은 주 시작일을 쓴다", () => {
    const { result, rerender } = renderDatePicker({
      visibleRange: "week",
      defaultViewDate: { year: 2027, month: 12, day: 26 },
    });

    rerender({
      today,
      yearRange,
      visibleRange: "week",
      defaultViewDate: { year: 2027, month: 12, day: 26 },
      weekStartsOn: 1,
    });

    expect(result.current.viewDate).toEqual({ year: 2027, month: 12, day: 20 });
    expect(result.current.months[0]?.weeks[0]?.cells[0]?.date).toEqual(result.current.viewDate);
    expect(result.current.nextButtonProps.disabled).toBe(false);
  });

  it("지원하는 마지막 날짜가 있는 주를 멈추지 않고 한 칸씩만 표시한다", () => {
    const end = { year: 9999, month: 12, day: 31 };

    const month = renderDatePicker({
      yearRange: { start: 9999, end: 9999 },
      today: end,
      defaultViewDate: end,
      weekStartsOn: 5,
    });

    const week = renderDatePicker({
      visibleRange: "week",
      yearRange: { start: 9999, end: 9999 },
      today: end,
      defaultViewDate: end,
      selectionMode: "range",
      defaultValue: { start: { year: 9999, month: 12, day: 27 } },
      constraints: [excludeDates(() => false)],
    });

    for (const { result } of [month, week]) {
      const keys = result.current.months[0]!.weeks.flatMap((row) =>
        row.cells.flatMap((cell) => (cell ? [cell.key] : [])),
      );

      expect(keys.filter((key) => key === "9999-12-31")).toHaveLength(1);
    }
  });

  it("today가 yearRange 밖이어도 렌더하고 표시 기준 날짜는 범위 안에 둔다", () => {
    const { result } = renderDatePicker({
      today: { year: 2026, month: 7, day: 30 },
      yearRange: { start: 2020, end: 2024 },
      defaultViewDate: undefined,
    });

    expect(result.current.viewDate.year).toBe(2024);

    expect(() => renderDatePicker({ today: { year: 2026, month: 2, day: 30 } })).toThrow(
      "유효한 Gregorian 날짜",
    );
  });

  it("유효하지 않은 날짜와 범위를 엄격하게 거부한다", () => {
    expect(() => renderDatePicker({ value: { year: 2026, month: 2, day: 30 } })).toThrow(
      "유효한 Gregorian 날짜",
    );

    expect(() =>
      renderDatePicker({
        selectionMode: "range",
        value: {
          start: { year: 2026, month: 7, day: 20 },
          end: { year: 2026, month: 7, day: 10 },
        },
      }),
    ).toThrow("start는 end보다 늦을 수 없습니다");
  });
});
