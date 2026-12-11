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
  useDatePickerRoot,
  useDatePickerSelection,
  useDatePickerWheelValue,
  type DatePickerActions,
  type DatePickerCell,
  type DatePickerCellState,
  type DatePickerRangeValue,
  type DatePickerSource,
  type DatePickerVisibleRange,
  type UseDatePickerProps,
  type UseDatePickerReturn,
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

// Month builds a 308px viewport from 7 items × 44px and centers it vertically in the calendar area.
// Week and Two Weeks use the small Wheel Picker size (5 items × 36px) as-is inside the popover.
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
       * Adds supplementary content below the default date number.
       * Prefer this prop whenever the date number should stay.
       * Called during render, and on the main thread for the first screen, so it must be a pure function.
       */
      renderDateCellSupplement?: (props: DatePickerCellContentRenderProps) => React.ReactNode;
      renderDateCellContent?: never;
    }
  | {
      /**
       * Low-level escape hatch that replaces the entire cell content when `renderDateCellSupplement`
       * is not enough. The date cell keeps its tap and accessibility structure.
       * Called during render, and on the main thread for the first screen, so it must be a pure function.
       */
      renderDateCellContent?: (props: DatePickerCellContentRenderProps) => React.ReactNode;
      renderDateCellSupplement?: never;
    };

/**
 * @platform Lynx
 *
 * 웹 대비 미지원 기능:
 * - 키보드, roving focus, `actionsRef.focusDate`: Lynx에 DOM 키보드 포커스 모델이 없음
 * - RTL: Lynx에 `Intl`이 없어 `ko`, `ja`, `en` locale만 구분함
 * - `twoMonths`, `continuous` layout은 아직 제공하지 않음
 * - 접근성 이름은 `ariaLabels` 대신 `accessibilityLabels`로 바꿈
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
  /** Selection and wheel values are as of the last root render; Calendar and Wheel subscribe to them. */
  api: UseDatePickerReturn;
  source: DatePickerSource;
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

    const { api, source } = useDatePickerRoot(props, { subscribe: false });
    const weekLayout = isWeekLayout(api.visibleRange);

    const popover = usePopover({
      open: weekLayout && api.isWheelOpen,
      // Closing by an outside tap commits the chosen month, just like closing with the title button.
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
      () => ({ api, source, classNames, renderDateCellContent, renderDateCellSupplement }),
      [api, source, classNames, renderDateCellContent, renderDateCellSupplement],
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
 * Remembers the navigation direction when the visible range changes. Date rows remount per visible range,
 * so the directional class replays its enter animation from the start. Nothing plays on the first render.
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
        {/* In Week and Two Weeks, the year-month Wheel popover anchors to the title button.
            Android leaves flattened views out of the accessibility tree, so flatten is off. */}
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
    const { api, source, classNames } = useDatePickerContext();
    const popover = usePopoverContext();
    const wheelValue = useDatePickerWheelValue(source);
    const weekLayout = isWeekLayout(api.visibleRange);

    // There is no close animation, so tear down the layer as soon as it closes.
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
        value: wheelValue.yearValue,
        onValueChange: api.wheel.onYearValueChange,
        loop: false,
      },
      {
        id: "month",
        "accessibility-label": api.accessibilityLabels.monthWheel,
        options: api.wheel.monthOptions,
        value: wheelValue.monthValue,
        onValueChange: api.wheel.onMonthValueChange,
        loop: true,
      },
    ];

    // readOnly blocks only value changes and still allows navigation, so it is not passed to the Wheel.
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

// Tap handlers are stable per date, so only display state and accessibility values are compared.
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
    const { api, source, classNames, renderDateCellContent, renderDateCellSupplement } =
      useDatePickerContext();

    const { value, getDateCell } = useDatePickerSelection(source);

    const range =
      api.selectionMode === "range" ? (value as DatePickerRangeValue | undefined) : undefined;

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
        {/* A new key per visible range remounts the date rows and replays the enter animation. */}
        <view key={month?.key}>
          {month?.weeks.map((week) => (
            <view key={week.key} className={classNames.weekRow}>
              {week.cells.map((weekCell, index) => {
                if (weekCell === null) {
                  return (
                    <view key={`${week.key}-empty-${index}`} className={classNames.emptyCell} />
                  );
                }

                // The root built `weekCell` from the same value unless the selection changed since.
                const cell = value === api.value ? weekCell : getDateCell(weekCell.date);

                return (
                  <DateCellView
                    key={cell.key}
                    cell={cell}
                    // Range completion reaches cells only through the band and strikethrough, so cells with the same result do not re-render.
                    rangeBackground={getRangeBackground(cell, rangeComplete)}
                    // While the end date is being chosen, the start date gets no strikethrough even if it is unavailable.
                    strikethrough={cell.isUnavailable && !(cell.isRangeStart && !rangeComplete)}
                    disabled={api.disabled}
                    renderDateCellContent={renderDateCellContent}
                    renderDateCellSupplement={renderDateCellSupplement}
                  />
                );
              })}
            </view>
          ))}
        </view>
      </view>
    );
  },
);

DatePickerCalendar.displayName = "DatePickerCalendar";

export type { DatePickerActions } from "@seed-design/lynx-react-date-picker";
