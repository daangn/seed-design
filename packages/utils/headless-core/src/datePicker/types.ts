/** 시간과 시간대를 포함하지 않는 Gregorian 달력 날짜입니다. */
export interface DatePickerDate {
  /** Gregorian 달력의 연도입니다. */
  year: number;
  /** 1부터 12까지의 월입니다. */
  month: number;
  /** 해당 월에 존재하는 날짜입니다. */
  day: number;
}

export interface DatePickerRangeValue {
  /** 선택한 범위의 시작일입니다. */
  start: DatePickerDate;
  /** 선택한 범위의 종료일입니다. 시작일만 선택한 동안에는 `undefined`입니다. */
  end?: DatePickerDate;
}

/** Gregorian 달력의 연도와 월입니다. */
export interface DatePickerYearMonth {
  /** Gregorian 달력의 연도입니다. */
  year: number;
  /** 1부터 12까지의 월입니다. */
  month: number;
}

export interface DatePickerMonthRange {
  /** 노출 범위의 첫 번째 월입니다. */
  start: DatePickerYearMonth;
  /** 노출 범위의 마지막 월입니다. */
  end: DatePickerYearMonth;
}

export type DatePickerSelectionMode = "single" | "range" | "multiple";
export type DatePickerVisibleRange = "month" | "twoMonths" | "continuous" | "week" | "twoWeeks";

export type DatePickerValue =
  | DatePickerDate
  | DatePickerRangeValue
  | readonly DatePickerDate[]
  | undefined;

export interface DatePickerConstraintContext {
  /** 현재 선택 모드입니다. */
  selectionMode: DatePickerSelectionMode;
  /** 현재 선택 값입니다. */
  value: DatePickerValue;
  /** Range에서 종료일을 고르는 중인 경우의 시작일입니다. */
  rangeStart: DatePickerDate | undefined;
  /** 후보 날짜를 선택하려는지, 기존 선택에서 해제하려는지 나타냅니다. */
  action: "select" | "deselect";
}

/**
 * 후보 날짜를 선택할 수 있으면 `true`를 반환합니다.
 *
 * 인자를 하나만 받는 `(date) => boolean` 함수도 사용할 수 있습니다.
 */
export type DatePickerConstraint = (
  candidate: DatePickerDate,
  context: DatePickerConstraintContext,
) => boolean;

/** @internal Day of week a week starts on. 0 is Sunday and 6 is Saturday. */
export type DatePickerWeekStartsOn = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** @internal Inclusive year bounds of a DatePicker. */
export interface DatePickerYearRange {
  start: number;
  end: number;
}
