import * as React from "@lynx-js/react";
import type { NodesRef } from "@lynx-js/types";
import {
  datePicker,
  datePickerSeedTagSpec,
  type DatePickerVariantProps,
} from "@seed-design/lynx-css/recipes/date-picker";
import {
  datePickerCell,
  type DatePickerCellVariantProps,
} from "@seed-design/lynx-css/recipes/date-picker-cell";
import { datePicker as vars } from "@seed-design/lynx-css/vars/component";
import {
  useDatePicker,
  type DatePickerActions,
  type DatePickerCell,
  type DatePickerCellState,
  type DatePickerRangeValue,
  type DatePickerVisibleRange,
  type UseDatePickerProps,
} from "@seed-design/lynx-react-date-picker";
import {
  PopoverAnchor,
  PopoverContent,
  PopoverPositioner,
  PopoverProvider,
  usePopover,
  usePopoverContext,
  type PopoverPositionerProps,
} from "@seed-design/lynx-react-popover";
import { PreferredMotionContext } from "@seed-design/lynx-react-scale-feedback";
import clsx from "clsx";
import type { LynxHostProps, LynxIconElementProps } from "../../types";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";
import { usePressFeedback } from "../../hooks/usePressFeedback";
import { ActionButton } from "../ActionButton/ActionButton";
import { Icon } from "../Icon/Icon";

// Month는 44px × 7개 항목으로 308px viewport를 만들고, 달력 자리 안에 세로 중앙 정렬합니다.
// Week·Two Weeks는 Wheel Picker small 크기(36px × 5개 항목)를 popover 안에 그대로 사용합니다.
const MONTH_WHEEL_ITEM_SIZE = 44;
const MONTH_WHEEL_VISIBLE_ITEM_COUNT = 7;
const MONTH_WHEEL_SCROLL_FOG_SIZE = 102;
const WEEK_WHEEL_POPOVER_GUTTER = 4;

type IconElement = React.ReactElement<LynxIconElementProps>;
type ViewEnter = NonNullable<DatePickerVariantProps["viewEnter"]>;

function isWeekLayout(visibleRange: DatePickerVisibleRange) {
  return visibleRange === "week" || visibleRange === "twoWeeks";
}

function getDateOrder(date: { year: number; month: number; day: number }) {
  return date.year * 10000 + date.month * 100 + date.day;
}

export interface DatePickerCellContentRenderProps extends DatePickerCellState {}

type DatePickerBehaviorProps = UseDatePickerProps extends infer Props
  ? Props extends UseDatePickerProps
    ? Omit<Props, "visibleRange" | "monthRange">
    : never
  : never;

type DatePickerCellCustomization =
  | {
      /**
       * 기본 날짜 숫자 아래에 부가 콘텐츠를 추가합니다.
       * 날짜 숫자를 유지하는 대부분의 사례에서는 이 prop을 우선 사용하세요.
       * 렌더 중에 호출되어 첫 화면에서는 Main Thread에서도 실행되므로 순수 함수여야 합니다.
       */
      renderDateCellSupplement?: (props: DatePickerCellContentRenderProps) => React.ReactNode;
      renderDateCellContent?: never;
    }
  | {
      /**
       * `renderDateCellSupplement`로 표현할 수 없을 때 내부 콘텐츠 전체를 교체하는
       * 저수준 이스케이프 해치입니다. 날짜 셀의 탭·접근성 구조는 유지됩니다.
       * 렌더 중에 호출되어 첫 화면에서는 Main Thread에서도 실행되므로 순수 함수여야 합니다.
       */
      renderDateCellContent?: (props: DatePickerCellContentRenderProps) => React.ReactNode;
      renderDateCellSupplement?: never;
    };

/**
 * @platform Lynx
 *
 * 웹 대비 미지원 기능:
 * - keyboard·roving focus·`actionsRef.focusDate`: Lynx에 DOM 키보드 포커스 모델이 없습니다.
 * - RTL: Lynx에 `Intl`이 없어 locale은 `ko`, `ja`, `en`만 구분합니다.
 * - `twoMonths`·`continuous` 레이아웃은 아직 제공하지 않습니다.
 * - `ariaLabels` 대신 `accessibilityLabels`로 접근성 이름을 재정의합니다.
 */
export type DatePickerRootProps = DatePickerBehaviorProps &
  Omit<LynxHostProps<"view">, "children"> &
  DatePickerCellCustomization & {
    /** Date Picker가 표시할 달력 레이아웃입니다. */
    visibleRange: DatePickerVisibleRange;

    /** 날짜 이동 action을 받는 ref입니다. */
    actionsRef?: React.Ref<DatePickerActions>;

    children?: React.ReactNode;
  };

interface DatePickerContextValue {
  api: ReturnType<typeof useDatePicker>;
  classNames: ReturnType<typeof datePicker>;
  renderDateCellContent: DatePickerRootProps["renderDateCellContent"];
  renderDateCellSupplement: DatePickerRootProps["renderDateCellSupplement"];
}

const DatePickerContext = React.createContext<DatePickerContextValue | null>(null);

function useDatePickerContext() {
  const context = React.useContext(DatePickerContext);
  if (!context) {
    throw new Error("DatePicker compound components must be used within DatePicker.Root");
  }
  return context;
}

export const DatePickerRoot = React.forwardRef<NodesRef, DatePickerRootProps>(
  (props, forwardedRef) => {
    const {
      children,
      className,
      renderDateCellContent,
      renderDateCellSupplement,
      actionsRef,
      selectionMode: _selectionMode,
      value: _value,
      defaultValue: _defaultValue,
      onValueChange: _onValueChange,
      viewDate: _viewDate,
      defaultViewDate: _defaultViewDate,
      onViewDateChange: _onViewDateChange,
      visibleRange,
      today: _today,
      locale: _locale,
      weekStartsOn: _weekStartsOn,
      yearRange: _yearRange,
      constraints: _constraints,
      disabled: _disabled,
      readOnly: _readOnly,
      rangeStartReadOnly: _rangeStartReadOnly,
      accessibilityLabels: _accessibilityLabels,
      ...nativeProps
    } = props;
    const api = useDatePicker(props);
    const weekLayout = isWeekLayout(api.visibleRange);
    const popover = usePopover({
      open: weekLayout && api.isWheelOpen,
      // 바깥을 탭해 닫아도 제목 버튼으로 닫을 때처럼 고른 월을 반영합니다.
      onOpenChange: (open) => {
        if (!open) api.closeWheel();
      },
      placement: "bottom-start",
      gutter: WEEK_WHEEL_POPOVER_GUTTER,
    });
    const preferredMotion = React.useContext(PreferredMotionContext);
    const viewEnter = useViewEnter(api.viewDate, preferredMotion === "reduced");
    const classNames = React.useMemo(
      () =>
        datePicker({
          visibleRange,
          wheelOpen: api.isWheelOpen,
          viewEnter,
          wheelPositioned: popover.positioned,
        }),
      [api.isWheelOpen, popover.positioned, viewEnter, visibleRange],
    );

    React.useImperativeHandle(actionsRef, () => api.actions, [api.actions]);

    const context = React.useMemo(
      () => ({ api, classNames, renderDateCellContent, renderDateCellSupplement }),
      [api, classNames, renderDateCellContent, renderDateCellSupplement],
    );

    return (
      <DatePickerContext.Provider value={context}>
        <PopoverProvider value={popover}>
          <view
            {...mergeProps(seedTagProps(seedTag(datePickerSeedTagSpec)), nativeProps)}
            {...(forwardedRef ? { ref: forwardedRef } : {})}
            className={clsx(classNames.root, className)}
          >
            {children}
          </view>
        </PopoverProvider>
      </DatePickerContext.Provider>
    );
  },
);
DatePickerRoot.displayName = "DatePickerRoot";

/**
 * 표시 구간이 바뀌면 이동 방향을 기억합니다. 날짜 줄은 표시 구간마다 새로 mount되어
 * 방향 class의 진입 애니메이션을 처음부터 재생합니다. 첫 렌더에서는 재생하지 않습니다.
 */
function useViewEnter(viewDate: { year: number; month: number; day: number }, reduced: boolean) {
  const viewOrder = getDateOrder(viewDate);
  const stateRef = React.useRef<{ order: number; enter: ViewEnter }>({
    order: viewOrder,
    enter: "none",
  });
  if (stateRef.current.order !== viewOrder) {
    stateRef.current = {
      order: viewOrder,
      enter: reduced ? "fade" : viewOrder > stateRef.current.order ? "next" : "previous",
    };
  }
  return stateRef.current.enter;
}

////////////////////////////////////////////////////////////////////////////////////

export interface DatePickerHeaderProps extends Omit<LynxHostProps<"view">, "children"> {
  /** 이전 버튼 아이콘입니다. */
  leftIcon: IconElement;
  /** 다음 버튼 아이콘입니다. */
  rightIcon: IconElement;
  /** 연·월 제목 옆에 표시하는 아이콘입니다. Wheel이 열리면 180도 회전합니다. */
  headerIcon: IconElement;
}

export const DatePickerHeader = React.forwardRef<NodesRef, DatePickerHeaderProps>(
  ({ leftIcon, rightIcon, headerIcon, className, ...nativeProps }, ref) => {
    const { api, classNames } = useDatePickerContext();

    return (
      <view
        {...nativeProps}
        {...(ref ? { ref } : {})}
        className={clsx(classNames.header, className)}
      >
        {/* Week·Two Weeks의 연·월 Wheel popover는 제목 버튼에 붙습니다.
            Android는 flatten된 view를 접근성 트리에 넣지 않으므로 flatten을 끕니다. */}
        <PopoverAnchor
          {...api.monthYearButtonProps}
          flatten={false}
          className={classNames.headerLabel}
        >
          <text className={classNames.headerLabelText}>{api.headerLabel}</text>
          <view className={classNames.headerChevron}>
            <Icon
              icon={headerIcon}
              size={vars.base.enabled.headerLabel.iconSize}
              color={vars.base.enabled.headerLabel.color}
            />
          </view>
        </PopoverAnchor>
        <view className={classNames.navigation}>
          <ActionButton
            {...api.previousButtonProps}
            variant="ghost"
            size="medium"
            layout="iconOnly"
          >
            <Icon icon={leftIcon} />
          </ActionButton>
          <ActionButton {...api.nextButtonProps} variant="ghost" size="medium" layout="iconOnly">
            <Icon icon={rightIcon} />
          </ActionButton>
        </view>
      </view>
    );
  },
);
DatePickerHeader.displayName = "DatePickerHeader";

////////////////////////////////////////////////////////////////////////////////////

export interface DatePickerWheelColumn {
  id: "year" | "month";
  "accessibility-label": string;
  options: readonly { value: string; label: string }[];
  value: string;
  onValueChange: (value: string) => void;
  loop: boolean;
}

export interface DatePickerWheelRenderProps {
  rootProps: {
    /** Month는 `medium`, Week·Two Weeks popover는 `small` 크기를 사용합니다. */
    size: "small" | "medium";
    itemSize?: number;
    visibleItemCount?: number;
    scrollFogSize?: number;
    disabled: boolean;
  };
  columns: readonly DatePickerWheelColumn[];
}

export interface DatePickerWheelProps extends Pick<
  PopoverPositionerProps,
  "container" | "overlayLevel" | "overlayViewProps"
> {
  children: (props: DatePickerWheelRenderProps) => React.ReactNode;
}

/**
 * 연·월 Wheel Picker 자리입니다. Month에서는 달력 자리를 덮고, Week·Two Weeks에서는 제목 아래 popover로
 * 엽니다. `container`·`overlayLevel`·`overlayViewProps`는 Week·Two Weeks popover 레이어에만 적용합니다.
 */
export const DatePickerWheel = React.forwardRef<NodesRef, DatePickerWheelProps>(
  ({ children, container, overlayLevel, overlayViewProps }, ref) => {
    const { api, classNames } = useDatePickerContext();
    const popover = usePopoverContext();
    const weekLayout = isWeekLayout(api.visibleRange);

    // 닫힘 애니메이션이 없으므로 닫히면 바로 레이어를 정리합니다.
    React.useEffect(() => {
      "background only";
      if (!popover.open && popover.mounted) popover.finishClose();
    }, [popover.open, popover.mounted, popover.finishClose]);

    if (!api.isWheelOpen) return null;

    const columns: readonly DatePickerWheelColumn[] = [
      {
        id: "year",
        "accessibility-label": api.accessibilityLabels.yearWheel,
        options: api.wheel.yearOptions,
        value: api.wheel.yearValue,
        onValueChange: api.wheel.onYearValueChange,
        loop: false,
      },
      {
        id: "month",
        "accessibility-label": api.accessibilityLabels.monthWheel,
        options: api.wheel.monthOptions,
        value: api.wheel.monthValue,
        onValueChange: api.wheel.onMonthValueChange,
        loop: true,
      },
    ];
    // readOnly는 값만 막고 달력 이동은 허용하므로 Wheel에는 넘기지 않습니다.
    const sharedRootProps = { disabled: api.disabled };

    if (weekLayout) {
      return (
        <PopoverPositioner
          container={container}
          overlayLevel={overlayLevel}
          overlayViewProps={overlayViewProps}
          className={classNames.wheelPositioner}
        >
          <PopoverContent {...(ref ? { ref } : {})} className={classNames.wheelPopover}>
            {children({ rootProps: { ...sharedRootProps, size: "small" }, columns })}
          </PopoverContent>
        </PopoverPositioner>
      );
    }

    return (
      <view {...(ref ? { ref } : {})} className={classNames.wheelContainer}>
        {children({
          rootProps: {
            ...sharedRootProps,
            size: "medium",
            itemSize: MONTH_WHEEL_ITEM_SIZE,
            visibleItemCount: MONTH_WHEEL_VISIBLE_ITEM_COUNT,
            scrollFogSize: MONTH_WHEEL_SCROLL_FOG_SIZE,
          },
          columns,
        })}
      </view>
    );
  },
);
DatePickerWheel.displayName = "DatePickerWheel";

////////////////////////////////////////////////////////////////////////////////////

type RangeBackground = NonNullable<DatePickerCellVariantProps["rangeBackground"]>;

function getRangeBackground(cell: DatePickerCell, rangeComplete: boolean): RangeBackground {
  if (!rangeComplete) return "none";
  if (cell.isInRange) return "full";
  if (cell.isRangeStart && !cell.isRangeEnd) return "start";
  if (cell.isRangeEnd && !cell.isRangeStart) return "end";
  return "none";
}

interface DateCellViewProps {
  cell: DatePickerCell;
  rangeBackground: RangeBackground;
  strikethrough: boolean;
  disabled: boolean;
  renderDateCellContent: DatePickerRootProps["renderDateCellContent"];
  renderDateCellSupplement: DatePickerRootProps["renderDateCellSupplement"];
}

const DateCellView = React.memo(
  function DateCellView({
    cell,
    rangeBackground,
    strikethrough,
    disabled,
    renderDateCellContent,
    renderDateCellSupplement,
  }: DateCellViewProps) {
    const { cellProps, key: _key, interactive: _interactive, ...renderProps } = cell;
    const solid = cell.isSelected && !cell.isInRange;
    const { pressed, pressTriggerProps } = usePressFeedback({
      disabled: !cell.interactive,
      scaleFeedback: false,
    });
    const classNames = datePickerCell({
      rangeBackground,
      visual: cell.isRangeStartReadOnly
        ? "readOnly"
        : cell.isInRange
          ? "none"
          : solid
            ? "selected"
            : cell.isToday
              ? "today"
              : "none",
      tone: disabled || cell.isUnavailable ? "disabled" : solid ? "inverse" : "default",
      strikethrough,
      interactive: cell.interactive,
      pressed,
    });

    return (
      <view {...cellProps} {...pressTriggerProps} flatten={false} className={classNames.root}>
        {rangeBackground === "none" ? null : <view className={classNames.rangeBackground} />}
        <view className={classNames.visual} />
        <view className={classNames.pressedOverlay} />
        <view className={classNames.content}>
          {renderDateCellContent ? (
            renderDateCellContent(renderProps)
          ) : (
            <>
              <view className={classNames.day}>
                <text className={classNames.dayText}>{cell.formattedDay}</text>
              </view>
              {renderDateCellSupplement?.(renderProps)}
            </>
          )}
        </view>
      </view>
    );
  },
  (previous, next) =>
    previous.rangeBackground === next.rangeBackground &&
    previous.strikethrough === next.strikethrough &&
    previous.disabled === next.disabled &&
    previous.renderDateCellContent === next.renderDateCellContent &&
    previous.renderDateCellSupplement === next.renderDateCellSupplement &&
    isSameCell(previous.cell, next.cell),
);

// 탭 handler는 날짜마다 고정되어 있어 표시 상태와 접근성 값만 비교합니다.
function isSameCell(a: DatePickerCell, b: DatePickerCell) {
  return (
    a.key === b.key &&
    a.isToday === b.isToday &&
    a.isSelected === b.isSelected &&
    a.isRangeStart === b.isRangeStart &&
    a.isRangeEnd === b.isRangeEnd &&
    a.isInRange === b.isInRange &&
    a.isUnavailable === b.isUnavailable &&
    a.isRangeStartReadOnly === b.isRangeStartReadOnly &&
    a.interactive === b.interactive &&
    a.formattedDay === b.formattedDay &&
    a.cellProps.bindtap === b.cellProps.bindtap &&
    a.cellProps["accessibility-label"] === b.cellProps["accessibility-label"] &&
    a.cellProps["accessibility-traits"] === b.cellProps["accessibility-traits"]
  );
}

export interface DatePickerCalendarProps extends Omit<LynxHostProps<"view">, "children"> {}

export const DatePickerCalendar = React.forwardRef<NodesRef, DatePickerCalendarProps>(
  ({ className, ...nativeProps }, ref) => {
    const { api, classNames, renderDateCellContent, renderDateCellSupplement } =
      useDatePickerContext();
    const range =
      api.selectionMode === "range" ? (api.value as DatePickerRangeValue | undefined) : undefined;
    const rangeComplete = range?.end !== undefined;
    const month = api.months[0];
    const wheelCoversCalendar = api.isWheelOpen && api.visibleRange === "month";

    return (
      <view
        {...nativeProps}
        {...(ref ? { ref } : {})}
        className={clsx(classNames.calendar, className)}
        {...(wheelCoversCalendar ? { "accessibility-elements-hidden": true } : {})}
      >
        <view className={classNames.weekdayRow}>
          {api.weekdayLabels.map((weekday) => (
            <view
              key={weekday.key}
              className={classNames.weekday}
              flatten={false}
              accessibility-element
              accessibility-label={weekday.long}
            >
              <text className={classNames.weekdayText}>{weekday.short}</text>
            </view>
          ))}
        </view>
        {/* 표시 구간마다 key를 바꿔 날짜 줄을 새로 mount하고 진입 애니메이션을 재생합니다. */}
        <view key={month?.key}>
          {month?.weeks.map((week) => (
            <view key={week.key} className={classNames.weekRow}>
              {week.cells.map((cell, index) =>
                cell === null ? (
                  <view key={`${week.key}-empty-${index}`} className={classNames.emptyCell} />
                ) : (
                  <DateCellView
                    key={cell.key}
                    cell={cell}
                    // Range 완료 여부는 띠와 취소선으로만 전달해 결과가 같은 셀은 다시 렌더하지 않습니다.
                    rangeBackground={getRangeBackground(cell, rangeComplete)}
                    // 종료일을 고르는 동안의 시작일은 선택할 수 없어도 취소선을 긋지 않습니다.
                    strikethrough={cell.isUnavailable && !(cell.isRangeStart && !rangeComplete)}
                    disabled={api.disabled}
                    renderDateCellContent={renderDateCellContent}
                    renderDateCellSupplement={renderDateCellSupplement}
                  />
                ),
              )}
            </view>
          ))}
        </view>
      </view>
    );
  },
);
DatePickerCalendar.displayName = "DatePickerCalendar";

export type { DatePickerActions } from "@seed-design/lynx-react-date-picker";
