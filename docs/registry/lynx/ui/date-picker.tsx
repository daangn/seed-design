import IconChevronDownSmallLine from "@karrotmarket/lynx-monochrome-icon/IconChevronDownSmallLine";
import IconChevronLeftLine from "@karrotmarket/lynx-monochrome-icon/IconChevronLeftLine";
import IconChevronRightLine from "@karrotmarket/lynx-monochrome-icon/IconChevronRightLine";
import * as React from "@lynx-js/react";
import { DatePicker as SeedDatePicker } from "@seed-design/lynx-react";
import { WheelPicker, type WheelPickerColumn } from "./wheel-picker";

type DatePickerRootRef = React.ComponentRef<typeof SeedDatePicker.Root>;

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

type DatePickerSharedProps = DistributiveOmit<
  SeedDatePicker.RootProps,
  "children" | "visibleRange"
>;

type DatePickerWheelLayerProps = Pick<SeedDatePicker.WheelProps, "container" | "overlayLevel">;

export type DatePickerCellContentRenderProps = SeedDatePicker.CellContentRenderProps;
export type DatePickerActions = SeedDatePicker.Actions;
export type DatePickerProps = DatePickerSharedProps;
export type WeekDatePickerProps = DatePickerSharedProps & DatePickerWheelLayerProps;
export type TwoWeekDatePickerProps = DatePickerSharedProps & DatePickerWheelLayerProps;

type DatePickerImplementationProps = DatePickerSharedProps &
  DatePickerWheelLayerProps & {
    visibleRange: SeedDatePicker.RootProps["visibleRange"];
  };

function renderWheelPicker({
  rootProps,
  columns,
}: SeedDatePicker.WheelRenderProps): React.ReactNode {
  const wheelPickerColumns: readonly WheelPickerColumn[] = columns;

  return <WheelPicker {...rootProps} columns={wheelPickerColumns} />;
}

const DatePickerImplementation = React.forwardRef<DatePickerRootRef, DatePickerImplementationProps>(
  ({ visibleRange, container, overlayLevel, ...props }, ref) => (
    <SeedDatePicker.Root {...(ref ? { ref } : {})} {...props} visibleRange={visibleRange}>
      <SeedDatePicker.Header
        leftIcon={<IconChevronLeftLine />}
        rightIcon={<IconChevronRightLine />}
        headerIcon={<IconChevronDownSmallLine />}
      />
      <SeedDatePicker.Wheel container={container} overlayLevel={overlayLevel}>
        {renderWheelPicker}
      </SeedDatePicker.Wheel>
      <SeedDatePicker.Calendar />
    </SeedDatePicker.Root>
  ),
);
DatePickerImplementation.displayName = "DatePickerImplementation";

/**
 * 한 달을 표시하는 날짜 선택 컴포넌트입니다.
 *
 * @see https://seed-design.io/lynx/components/date-picker
 */
export const DatePicker = React.forwardRef<DatePickerRootRef, DatePickerProps>((props, ref) => (
  <DatePickerImplementation {...(ref ? { ref } : {})} {...props} visibleRange="month" />
));
DatePicker.displayName = "DatePicker";

/**
 * 한 주를 표시하는 날짜 선택 컴포넌트입니다. 연·월 Wheel은 제목 아래 popover로 엽니다.
 *
 * @see https://seed-design.io/lynx/components/date-picker
 */
export const WeekDatePicker = React.forwardRef<DatePickerRootRef, WeekDatePickerProps>(
  (props, ref) => (
    <DatePickerImplementation {...(ref ? { ref } : {})} {...props} visibleRange="week" />
  ),
);
WeekDatePicker.displayName = "WeekDatePicker";

/**
 * 연속한 두 주를 표시하는 날짜 선택 컴포넌트입니다. 연·월 Wheel은 제목 아래 popover로 엽니다.
 *
 * @see https://seed-design.io/lynx/components/date-picker
 */
export const TwoWeekDatePicker = React.forwardRef<DatePickerRootRef, TwoWeekDatePickerProps>(
  (props, ref) => (
    <DatePickerImplementation {...(ref ? { ref } : {})} {...props} visibleRange="twoWeeks" />
  ),
);
TwoWeekDatePicker.displayName = "TwoWeekDatePicker";
