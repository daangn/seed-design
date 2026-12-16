import { act, renderHook } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";
import {
  dateOnOrAfter,
  excludeDates,
  maxSelectionCount,
  rangeDayCountAtLeast,
  rangeDayCountAtMost,
  useDatePicker,
  type DatePickerCell,
  type DatePickerConstraintContext,
  type UseDatePickerProps,
} from "./index.js";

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

type DatePickerResult = ReturnType<typeof renderDatePicker>["result"];

function getCell(result: DatePickerResult, day: number) {
  const cell = result.current.months
    .flatMap((month) => month.weeks)
    .flatMap((week) => week.cells)
    .find((candidate): candidate is DatePickerCell => candidate?.date.day === day);

  if (!cell) throw new Error(`${day}일 셀을 찾지 못했습니다.`);
  return cell;
}

function tap(result: DatePickerResult, day: number) {
  act(() => getCell(result, day).cellProps.bindtap());
}

describe("useDatePicker", () => {
  it("locale에 맞는 요일·연도 문구와 월의 실제 주 수를 사용한다", () => {
    const ko = renderDatePicker({ locale: "ko-KR" });
    const en = renderDatePicker({ locale: "en-US" });
    const ja = renderDatePicker({ locale: ["fr-FR", "ja-JP"] });

    expect(ko.result.current.weekdayLabels.map((weekday) => weekday.short)).toEqual([
      "일",
      "월",
      "화",
      "수",
      "목",
      "금",
      "토",
    ]);

    expect(en.result.current.weekdayLabels[0]?.long).toBe("Sunday");
    expect(ja.result.current.weekdayLabels[0]?.long).toBe("日曜日");
    expect(ko.result.current.wheel.yearOptions[1]?.label).toBe("2026년");
    expect(en.result.current.wheel.yearOptions[1]?.label).toBe("2026");
    expect(en.result.current.headerLabel).toBe("July 2026");
    expect(ja.result.current.headerLabel).toBe("2026年7月");
    expect(ko.result.current.months[0]?.weeks).toHaveLength(5);
  });

  it("weekStartsOn으로 요일 순서와 주 구성을 바꾼다", () => {
    const { result } = renderDatePicker({ weekStartsOn: 1 });

    expect(result.current.weekdayLabels[0]?.short).toBe("월");
    expect(result.current.months[0]?.weeks[0]?.key).toBe("2026-06-29");
  });

  it("월요일 시작 locale에서도 weekStartsOn을 생략하면 일요일, 1을 넘기면 월요일로 시작한다", () => {
    const omitted = renderDatePicker({ locale: "en-GB" });
    const mondayFirst = renderDatePicker({ locale: "en-GB", weekStartsOn: 1 });

    expect(omitted.result.current.weekdayLabels[0]?.long).toBe("Sunday");
    expect(omitted.result.current.months[0]?.weeks[0]?.key).toBe("2026-06-28");
    expect(mondayFirst.result.current.weekdayLabels[0]?.long).toBe("Monday");
    expect(mondayFirst.result.current.months[0]?.weeks[0]?.key).toBe("2026-06-29");
  });

  it("4·5·6주 월과 윤년 2월을 렌더링한다", () => {
    const february2026 = renderDatePicker({ defaultViewDate: { year: 2026, month: 2, day: 1 } });
    const august2026 = renderDatePicker({ defaultViewDate: { year: 2026, month: 8, day: 1 } });

    const february2028 = renderDatePicker({
      yearRange: { start: 2026, end: 2028 },
      defaultViewDate: { year: 2028, month: 2, day: 1 },
    });

    expect(february2026.result.current.months[0]?.weeks).toHaveLength(4);
    expect(august2026.result.current.months[0]?.weeks).toHaveLength(6);

    expect(
      february2028.result.current.months[0]?.weeks
        .flatMap((week) => week.cells)
        .filter((cell) => cell !== null),
    ).toHaveLength(29);
  });

  it("single 모드에서 날짜를 선택하고 선택 상태를 접근성 trait로 알린다", () => {
    const onValueChange = rs.fn();
    const { result } = renderDatePicker({ onValueChange });

    tap(result, 15);

    expect(result.current.value).toEqual({ year: 2026, month: 7, day: 15 });
    expect(onValueChange).toHaveBeenCalledWith({ year: 2026, month: 7, day: 15 });
    expect(getCell(result, 15).isSelected).toBe(true);
    expect(getCell(result, 15).cellProps["accessibility-traits"]).toBe("selected");
  });

  it("날짜 셀의 접근성 이름에 전체 날짜와 오늘을 담는다", () => {
    const ko = renderDatePicker();
    const en = renderDatePicker({ locale: "en" });

    expect(getCell(ko.result, 30).cellProps["accessibility-label"]).toBe(
      "2026년 7월 30일 목요일, 오늘",
    );

    expect(getCell(en.result, 1).cellProps["accessibility-label"]).toBe("Wednesday, July 1, 2026");
  });

  it("날짜 셀의 탭 handler는 선택이 바뀌어도 같은 함수를 유지한다", () => {
    const { result } = renderDatePicker();
    const handler = getCell(result, 20).cellProps.bindtap;

    tap(result, 15);
    expect(getCell(result, 20).cellProps.bindtap).toBe(handler);

    act(() => getCell(result, 20).cellProps.bindtap());
    expect(result.current.value).toEqual({ year: 2026, month: 7, day: 20 });
  });

  it("range 모드에서 시작일과 종료일을 순서대로 선택한다", () => {
    const { result } = renderDatePicker({ selectionMode: "range" });

    tap(result, 10);
    expect(result.current.value).toEqual({ start: { year: 2026, month: 7, day: 10 } });

    tap(result, 13);

    expect(result.current.value).toEqual({
      start: { year: 2026, month: 7, day: 10 },
      end: { year: 2026, month: 7, day: 13 },
    });

    expect(getCell(result, 10).isRangeStart).toBe(true);
    expect(getCell(result, 11).isInRange).toBe(true);
    expect(getCell(result, 13).isRangeEnd).toBe(true);

    tap(result, 5);
    expect(result.current.value).toEqual({ start: { year: 2026, month: 7, day: 5 } });
  });

  it("최소 1일 Range는 같은 날짜를 체크인·체크아웃으로 선택할 수 있다", () => {
    const { result } = renderDatePicker({
      selectionMode: "range",
      constraints: [rangeDayCountAtLeast(1)],
    });

    tap(result, 10);
    tap(result, 10);

    expect(result.current.value).toEqual({
      start: { year: 2026, month: 7, day: 10 },
      end: { year: 2026, month: 7, day: 10 },
    });
  });

  it("multiple 모드에서 값을 날짜순으로 정렬하고 선택 해제를 허용한다", () => {
    const { result } = renderDatePicker({ selectionMode: "multiple" });

    tap(result, 20);
    tap(result, 10);

    expect(result.current.value).toEqual([
      { year: 2026, month: 7, day: 10 },
      { year: 2026, month: 7, day: 20 },
    ]);

    tap(result, 20);
    expect(result.current.value).toEqual([{ year: 2026, month: 7, day: 10 }]);
  });

  it("선택 없이 multiple 모드로 바꾸면 빈 배열을 반환한다", () => {
    const { result, rerender } = renderDatePicker();

    rerender({
      today,
      yearRange,
      defaultViewDate: { year: 2026, month: 7, day: 1 },
      selectionMode: "multiple",
    });

    expect(result.current.value).toEqual([]);
  });

  it("multiple 값에 중복 날짜가 있으면 거부한다", () => {
    expect(() =>
      renderDatePicker({
        selectionMode: "multiple",
        defaultValue: [
          { year: 2026, month: 7, day: 10 },
          { year: 2026, month: 7, day: 10 },
        ],
      }),
    ).toThrow("중복 날짜");
  });

  it("constraint에 실패한 날짜는 선택할 수 없고 disabled trait를 가진다", () => {
    const onValueChange = rs.fn();

    const { result } = renderDatePicker({
      constraints: [dateOnOrAfter({ year: 2026, month: 7, day: 10 })],
      onValueChange,
    });

    const unavailable = getCell(result, 9);

    expect(unavailable.isUnavailable).toBe(true);
    expect(unavailable.interactive).toBe(false);
    expect(unavailable.cellProps["accessibility-traits"]).toBe("disabled");

    tap(result, 9);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("constraints가 바뀌면 선택된 날짜도 선택할 수 없는 상태로 표시한다", () => {
    const { result, rerender } = renderDatePicker({
      defaultValue: { year: 2026, month: 7, day: 9 },
    });

    rerender({
      today,
      yearRange,
      defaultViewDate: { year: 2026, month: 7, day: 1 },
      defaultValue: { year: 2026, month: 7, day: 9 },
      constraints: [dateOnOrAfter({ year: 2026, month: 7, day: 10 })],
    });

    expect(getCell(result, 9).isSelected).toBe(true);
    expect(getCell(result, 9).isUnavailable).toBe(true);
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

  it("rangeDayCountAtMost는 시작일을 포함한 최대 일수까지만 허용한다", () => {
    const { result } = renderDatePicker({
      selectionMode: "range",
      defaultValue: { start: { year: 2026, month: 7, day: 10 } },
      constraints: [rangeDayCountAtMost(5)],
    });

    expect(getCell(result, 14).isUnavailable).toBe(false);
    expect(getCell(result, 15).isUnavailable).toBe(true);
  });

  it("읽기 전용 Range 시작일을 유지하고 종료일만 변경한다", () => {
    const onValueChange = rs.fn();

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
    expect(getCell(result, 7).cellProps["accessibility-label"]).toContain("읽기 전용 시작일");
    expect(getCell(result, 6).isUnavailable).toBe(true);

    tap(result, 7);
    expect(onValueChange).not.toHaveBeenCalled();

    tap(result, 12);

    expect(onValueChange).toHaveBeenCalledWith({
      start: { year: 2026, month: 7, day: 7 },
      end: { year: 2026, month: 7, day: 12 },
    });
  });

  it("읽기 전용 Range 시작일은 constraint보다 우선하고 완료 후에도 context에 유지된다", () => {
    const contexts: DatePickerConstraintContext[] = [];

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
    expect(contexts[contexts.length - 1]?.rangeStart).toEqual({ year: 2026, month: 7, day: 7 });
  });

  it("rangeStartReadOnly에는 초기 Range 값이 필요하다", () => {
    expect(() =>
      renderDatePicker({ selectionMode: "range", rangeStartReadOnly: true } as UseDatePickerProps),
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

    tap(result, 10);
    expect(result.current.value).toEqual([]);
  });

  it("disabled와 readOnly는 선택을 막고, disabled만 이동을 막는다", () => {
    const disabled = renderDatePicker({ disabled: true });
    const readOnly = renderDatePicker({ readOnly: true });

    tap(disabled.result, 15);
    tap(readOnly.result, 15);

    expect(disabled.result.current.value).toBeUndefined();
    expect(readOnly.result.current.value).toBeUndefined();
    expect(getCell(disabled.result, 15).cellProps["accessibility-traits"]).toBe("disabled");
    expect(getCell(readOnly.result, 15).interactive).toBe(false);
    expect(disabled.result.current.nextButtonProps.disabled).toBe(true);
    expect(disabled.result.current.monthYearButtonProps).not.toHaveProperty("bindtap");
    expect(readOnly.result.current.nextButtonProps.disabled).toBe(false);
  });

  it("이전·다음 버튼은 표시 월을 옮기고 yearRange 끝에서 비활성화된다", () => {
    const { result } = renderDatePicker({
      defaultViewDate: { year: 2027, month: 11, day: 1 },
    });

    act(() => result.current.nextButtonProps.bindtap());
    expect(result.current.viewDate).toEqual({ year: 2027, month: 12, day: 1 });
    expect(result.current.nextButtonProps.disabled).toBe(true);
    expect(result.current.previousButtonProps.disabled).toBe(false);
  });

  it("Wheel Picker에서 고른 연도와 월은 닫을 때 표시 날짜에 반영한다", () => {
    const onViewDateChange = rs.fn();
    const { result } = renderDatePicker({ onViewDateChange });

    act(() => result.current.monthYearButtonProps.bindtap?.());
    act(() => result.current.wheel.onMonthValueChange("8"));

    expect(result.current.isWheelOpen).toBe(true);
    expect(result.current.monthYearButtonProps["accessibility-value"]).toBe("expanded");
    expect(result.current.wheel.monthValue).toBe("8");
    expect(result.current.viewDate).toEqual({ year: 2026, month: 7, day: 1 });
    expect(onViewDateChange).not.toHaveBeenCalled();
    expect(result.current.nextButtonProps.disabled).toBe(true);

    act(() => result.current.nextButtonProps.bindtap());
    expect(result.current.viewDate).toEqual({ year: 2026, month: 7, day: 1 });

    act(() => result.current.monthYearButtonProps.bindtap?.());

    expect(result.current.isWheelOpen).toBe(false);
    expect(result.current.viewDate).toEqual({ year: 2026, month: 8, day: 1 });
    expect(result.current.months[0]?.weeks).toHaveLength(6);
    expect(onViewDateChange).toHaveBeenCalledWith({ year: 2026, month: 8, day: 1 });
  });

  it("Week에서 closeWheel은 고른 월을 반영하고 닫힌 상태에서는 표시 날짜를 바꾸지 않는다", () => {
    const onViewDateChange = rs.fn();
    const { result } = renderDatePicker({ visibleRange: "week", onViewDateChange });
    const initialViewDate = result.current.viewDate;

    act(() => result.current.closeWheel());
    expect(result.current.viewDate).toEqual(initialViewDate);
    expect(onViewDateChange).not.toHaveBeenCalled();

    act(() => result.current.monthYearButtonProps.bindtap?.());
    act(() => result.current.wheel.onMonthValueChange("9"));
    act(() => result.current.closeWheel());

    expect(result.current.isWheelOpen).toBe(false);

    expect(result.current.months[0]?.weeks[0]?.cells.some((cell) => cell?.date.month === 9)).toBe(
      true,
    );

    expect(onViewDateChange).toHaveBeenCalledTimes(1);
  });

  it("Week가 두 달에 걸치면 다음 달을 제목과 Wheel Picker의 기준 월로 사용한다", () => {
    const onViewDateChange = rs.fn();
    const { result } = renderDatePicker({ visibleRange: "week", onViewDateChange });

    expect(result.current.months[0]?.weeks[0]?.cells).toHaveLength(7);
    act(() => result.current.monthYearButtonProps.bindtap?.());
    expect(result.current.wheel.monthValue).toBe("7");
    act(() => result.current.closeWheel());
    expect(result.current.viewDate).toEqual({ year: 2026, month: 6, day: 28 });
    expect(onViewDateChange).not.toHaveBeenCalled();

    act(() => result.current.monthYearButtonProps.bindtap?.());
    act(() => result.current.wheel.onYearValueChange("2025"));
    act(() => result.current.wheel.onMonthValueChange("1"));
    act(() => result.current.closeWheel());

    expect(result.current.viewDate).toEqual({ year: 2024, month: 12, day: 29 });
    expect(result.current.headerLabel).toBe("2025년 1월");
    expect(result.current.months[0]?.label).toBe("2025년 1월");
  });

  it("Week에서 연도를 바꿨다가 원래 연·월로 되돌려 닫으면 표시 주를 유지한다", () => {
    const onViewDateChange = rs.fn();

    const { result } = renderDatePicker({
      visibleRange: "week",
      defaultViewDate: { year: 2026, month: 7, day: 15 },
      onViewDateChange,
    });

    expect(result.current.viewDate).toEqual({ year: 2026, month: 7, day: 12 });

    act(() => result.current.monthYearButtonProps.bindtap?.());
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
    expect(result.current.nextButtonProps["accessibility-label"]).toBe("다음 2주");

    act(() => result.current.nextButtonProps.bindtap());

    expect(result.current.viewDate).toEqual({ year: 2026, month: 7, day: 12 });
  });

  it("Two Weeks는 첫 줄의 가운데 날짜가 속한 월을 제목으로 쓰고, 그 월이 범위 밖이면 범위 안쪽 월을 쓴다", () => {
    const julyMajority = renderDatePicker({
      visibleRange: "twoWeeks",
      defaultViewDate: { year: 2026, month: 7, day: 30 },
    });

    expect(julyMajority.result.current.headerLabel).toBe("2026년 7월");

    const aprilMajority = renderDatePicker({
      visibleRange: "twoWeeks",
      defaultViewDate: { year: 2026, month: 4, day: 2 },
    });

    expect(aprilMajority.result.current.headerLabel).toBe("2026년 4월");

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

  it("yearRange 밖으로 이어지는 Week의 날짜는 선택할 수 없다", () => {
    const { result } = renderDatePicker({
      visibleRange: "week",
      yearRange: { start: 2026, end: 2026 },
      defaultViewDate: { year: 2026, month: 12, day: 31 },
    });

    const nextYearCell = result.current.months[0]?.weeks[0]?.cells.find(
      (cell) => cell?.date.year === 2027,
    );

    expect(nextYearCell?.isUnavailable).toBe(true);
    expect(nextYearCell?.cellProps["accessibility-traits"]).toBe("disabled");
  });

  it("Two Weeks에서 Wheel로 고른 월을 제목과 Wheel이 유지한다", () => {
    const { result } = renderDatePicker({ visibleRange: "twoWeeks" });

    act(() => result.current.monthYearButtonProps.bindtap?.());
    act(() => result.current.wheel.onMonthValueChange("8"));
    act(() => result.current.monthYearButtonProps.bindtap?.());

    expect(result.current.headerLabel).toBe("2026년 8월");
    act(() => result.current.monthYearButtonProps.bindtap?.());
    expect(result.current.wheel.monthValue).toBe("8");
  });

  it("Wheel을 연 동안 navigateToDate로 이동하면 값을 바꾸지 않고 닫아도 이동을 유지한다", () => {
    const { result } = renderDatePicker();

    act(() => result.current.monthYearButtonProps.bindtap?.());
    act(() => result.current.actions.navigateToDate({ year: 2026, month: 8, day: 20 }));
    act(() => result.current.monthYearButtonProps.bindtap?.());

    expect(result.current.viewDate).toEqual({ year: 2026, month: 8, day: 1 });
  });

  it("Week에서 내보낸 범위 첫 주의 시작일을 제어 viewDate로 다시 받을 수 있다", () => {
    const onViewDateChange = rs.fn();

    const { result } = renderDatePicker({
      visibleRange: "week",
      defaultViewDate: { year: 2025, month: 1, day: 6 },
      onViewDateChange,
    });

    act(() => result.current.previousButtonProps.bindtap());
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

  it("today가 yearRange 밖이어도 렌더링한다", () => {
    expect(() =>
      renderDatePicker({ yearRange: { start: 2020, end: 2024 }, defaultViewDate: undefined }),
    ).not.toThrow();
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

  it("navigateToDate는 표시 범위를 옮기고 범위 밖 날짜를 거부한다", () => {
    const { result } = renderDatePicker();

    act(() => result.current.actions.navigateToDate({ year: 2026, month: 10, day: 20 }));
    expect(result.current.viewDate).toEqual({ year: 2026, month: 10, day: 1 });

    expect(() => result.current.actions.navigateToDate({ year: 2030, month: 1, day: 1 })).toThrow();
  });

  it("monthRange로 이동 범위를 좁힌다", () => {
    const { result } = renderDatePicker({
      monthRange: { start: { year: 2026, month: 7 }, end: { year: 2026, month: 8 } },
    });

    expect(result.current.previousButtonProps.disabled).toBe(true);
    act(() => result.current.nextButtonProps.bindtap());
    expect(result.current.viewDate).toEqual({ year: 2026, month: 8, day: 1 });
    expect(result.current.nextButtonProps.disabled).toBe(true);
  });

  it("유효하지 않은 날짜와 범위를 거부한다", () => {
    expect(() => renderDatePicker({ defaultValue: { year: 2026, month: 2, day: 30 } })).toThrow(
      "유효한 Gregorian 날짜",
    );

    expect(() => renderDatePicker({ yearRange: { start: 2027, end: 2026 } })).toThrow();

    expect(() =>
      renderDatePicker({
        monthRange: { start: { year: 2026, month: 9 }, end: { year: 2026, month: 8 } },
      }),
    ).toThrow();
  });
});

describe("useDatePicker render scenarios", () => {
  it("uncontrolled 선택과 이동", async () => {
    let hook!: ReturnType<typeof renderDatePicker>;

    await expectRenderSnapshot(() => {
      hook = renderDatePicker();
    }, "mount");

    await expectRenderSnapshot(() => tap(hook.result, 15), "select date");
    expect(hook.result.current.value).toEqual({ year: 2026, month: 7, day: 15 });

    await expectRenderSnapshot(
      () => act(() => hook.result.current.nextButtonProps.bindtap()),
      "next month",
    );

    expect(hook.result.current.viewDate).toEqual({ year: 2026, month: 8, day: 1 });
  });

  it("disabled 상태의 탭", async () => {
    let hook!: ReturnType<typeof renderDatePicker>;

    await expectRenderSnapshot(() => {
      hook = renderDatePicker({ disabled: true });
    }, "mount");

    await expectRenderSnapshot(() => tap(hook.result, 15), "tap disabled date");
    expect(hook.result.current.value).toBeUndefined();
  });
});
