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
export type DatePickerVisibleRange = "month" | "week" | "twoWeeks";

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

export interface DatePickerAccessibilityLabels {
  /** 이전 달 버튼의 접근성 이름입니다. */
  previousMonth: string;
  /** 다음 달 버튼의 접근성 이름입니다. */
  nextMonth: string;
  /** 이전 주 버튼의 접근성 이름입니다. */
  previousWeek: string;
  /** 다음 주 버튼의 접근성 이름입니다. */
  nextWeek: string;
  /** Two Weeks의 이전 2주 버튼 접근성 이름입니다. */
  previousTwoWeeks: string;
  /** Two Weeks의 다음 2주 버튼 접근성 이름입니다. */
  nextTwoWeeks: string;
  /** 연도 Wheel의 접근성 이름입니다. */
  yearWheel: string;
  /** 월 Wheel의 접근성 이름입니다. */
  monthWheel: string;
  /** 변경할 수 없는 Range 시작일을 설명하는 접근성 이름입니다. */
  readOnlyRangeStart: string;
  /** 오늘 날짜 셀에 덧붙이는 접근성 문구입니다. */
  today: string;
  /** Android에서 선택한 날짜 셀에 덧붙이는 접근성 문구입니다. iOS는 `selected` trait로 알립니다. */
  selected: string;
  /** Android에서 선택할 수 없는 날짜 셀에 덧붙이는 접근성 문구입니다. iOS는 `disabled` trait로 알립니다. */
  unavailable: string;
}

export interface DatePickerActions {
  /** 해당 날짜가 보이도록 표시 구간을 이동합니다. */
  navigateToDate: (date: DatePickerDate) => void;
}

export interface DatePickerCommonProps {
  /**
   * 날짜 선택 방식입니다.
   *
   * - `single`: 하나의 날짜를 선택합니다.
   * - `range`: 시작일과 종료일로 이루어진 날짜 범위를 선택합니다.
   * - `multiple`: 여러 날짜를 선택합니다.
   *
   * @default "single"
   */
  selectionMode?: DatePickerSelectionMode;
  /**
   * 한 번에 표시할 달력 범위입니다.
   *
   * @default "month"
   */
  visibleRange?: DatePickerVisibleRange;
  /** 제어할 표시 기준 날짜입니다. Month 계열에서는 월의 첫날, Week·Two Weeks에서는 주 시작일로 정규화합니다. */
  viewDate?: DatePickerDate;
  /** 제어하지 않는 방식으로 사용할 때의 초기 표시 기준 날짜입니다. */
  defaultViewDate?: DatePickerDate;
  /** 표시 기준 날짜가 바뀔 때 호출됩니다. */
  onViewDateChange?: (value: DatePickerDate) => void;
  /** 오늘로 표시할 날짜입니다. 테스트에서 현재 날짜를 고정할 때 사용할 수 있습니다. */
  today?: DatePickerDate;
  /**
   * 월·요일·날짜 표기와 기본 접근성 이름의 언어를 결정합니다.
   * Lynx에는 `Intl`이 없어 언어 하위 태그가 `ko`, `ja`, `en`인 locale만 구분합니다.
   * 배열이면 지원하는 첫 locale을 쓰고, 지원하는 locale이 없으면 `en`을 씁니다.
   *
   * @default "ko-KR"
   */
  locale?: string | string[];
  /**
   * 주 시작 요일입니다. 0은 일요일, 6은 토요일입니다.
   * 생략하면 locale과 관계없이 일요일로 시작합니다. 다른 요일이 필요하면 `weekStartsOn`을 넘깁니다.
   *
   * @default 0
   */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /**
   * 이동하고 선택할 수 있는 연도 범위입니다. 양끝 연도를 포함합니다.
   *
   * @default today.year ± 100
   */
  yearRange?: {
    start: number;
    end: number;
  };
  /**
   * 이동하고 선택할 수 있는 월 범위입니다. 양끝 월을 포함합니다.
   *
   * 생략하면 `yearRange.start`의 1월부터 `yearRange.end`의 12월까지입니다.
   */
  monthRange?: DatePickerMonthRange;
  /** 날짜 선택 조건입니다. 모든 함수가 `true`를 반환해야 선택할 수 있습니다. */
  constraints?: readonly DatePickerConstraint[];
  /** 모든 조작을 비활성화합니다. */
  disabled?: boolean;
  /** 달력 이동은 허용하되 값을 변경하지 못하게 합니다. */
  readOnly?: boolean;
  /** 루트, 이전·다음 버튼, 연도·월 Wheel의 접근성 이름을 재정의합니다. */
  accessibilityLabels?: Partial<DatePickerAccessibilityLabels>;
}

export interface DatePickerSelectionValueProps<Value, ChangeValue = Value> {
  /** 제어할 선택 값입니다. 값의 형태는 `selectionMode`에 따라 결정됩니다. */
  value?: Value;
  /** 제어하지 않는 방식으로 사용할 때의 초기 선택 값입니다. */
  defaultValue?: Value;
  /**
   * 선택 값이 바뀔 때 호출됩니다.
   *
   * `multiple`에서는 날짜가 오름차순으로 정렬된 배열을 전달합니다.
   */
  onValueChange?: (value: ChangeValue) => void;
}

export interface DatePickerSingleProps
  extends DatePickerCommonProps, DatePickerSelectionValueProps<DatePickerDate> {
  selectionMode?: "single";
  rangeStartReadOnly?: never;
}

export interface DatePickerRangeBaseProps extends DatePickerCommonProps {
  selectionMode: "range";
}

type DatePickerMutableRangeProps = DatePickerRangeBaseProps &
  DatePickerSelectionValueProps<DatePickerRangeValue> & {
    rangeStartReadOnly?: false;
  };

export type DatePickerReadOnlyRangeProps = DatePickerRangeBaseProps & {
  /** 현재 Range의 시작일을 유지하고 종료일만 변경할 수 있게 합니다. */
  rangeStartReadOnly: true;
  onValueChange?: (value: DatePickerRangeValue) => void;
} & (
    | {
        value: DatePickerRangeValue;
        defaultValue?: DatePickerRangeValue;
      }
    | {
        value?: undefined;
        defaultValue: DatePickerRangeValue;
      }
  );

export type DatePickerRangeProps = DatePickerMutableRangeProps | DatePickerReadOnlyRangeProps;

export interface DatePickerMultipleProps
  extends
    DatePickerCommonProps,
    DatePickerSelectionValueProps<readonly DatePickerDate[], DatePickerDate[]> {
  selectionMode: "multiple";
  rangeStartReadOnly?: never;
}

export type UseDatePickerProps =
  | DatePickerSingleProps
  | DatePickerRangeProps
  | DatePickerMultipleProps;

export interface DatePickerCellState {
  /** 셀이 나타내는 날짜입니다. */
  date: DatePickerDate;
  /** 표시할 날짜 숫자입니다. */
  formattedDay: string;
  /** 오늘인지 여부입니다. */
  isToday: boolean;
  /** 현재 선택에 포함되는지 여부입니다. */
  isSelected: boolean;
  /** 선택 범위의 시작일인지 여부입니다. */
  isRangeStart: boolean;
  /** 선택 범위의 종료일인지 여부입니다. */
  isRangeEnd: boolean;
  /** 시작일과 종료일 사이의 날짜인지 여부입니다. */
  isInRange: boolean;
  /** constraint에 의해 선택할 수 없는지 여부입니다. */
  isUnavailable: boolean;
  /** Range 시작일이 읽기 전용인지 여부입니다. */
  isRangeStartReadOnly: boolean;
}

export interface DatePickerCellProps {
  bindtap: () => void;
  "accessibility-element": true;
  "accessibility-label": string;
  "accessibility-traits": "button" | "selected" | "disabled";
}

export interface DatePickerCell extends DatePickerCellState {
  key: string;
  /** 탭할 수 있는지 여부입니다. disabled·readOnly·선택 불가·읽기 전용 시작일이면 `false`입니다. */
  interactive: boolean;
  /** 날짜 셀 native 요소에 전달할 탭·접근성 props입니다. */
  cellProps: DatePickerCellProps;
}

export interface DatePickerWeek {
  key: string;
  cells: readonly (DatePickerCell | null)[];
}

export interface DatePickerMonth {
  key: string;
  date: DatePickerDate;
  label: string;
  weeks: readonly DatePickerWeek[];
}
