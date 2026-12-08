declare interface DatePickerVariant {
  /**
  * @default "month"
  */
  visibleRange: "month" | "twoMonths" | "continuous" | "week" | "twoWeeks";
}

declare type DatePickerVariantMap = {
  [key in keyof DatePickerVariant]: Array<DatePickerVariant[key]>;
};

export declare type DatePickerVariantProps = Partial<DatePickerVariant>;

export declare type DatePickerSlotName = "root" | "header" | "headerLabel" | "headerChevron" | "navigation" | "navigationButton" | "twoMonthHeader" | "twoMonthLabel" | "twoMonthNavigationButton" | "weekdayRow" | "weekday" | "months" | "month" | "monthLabel" | "grid" | "weekRow" | "dateCell" | "dateButton" | "dateContent" | "emptyCell" | "continuousScroll" | "continuousContent" | "continuousSpacer" | "wheelContainer" | "wheelPositioner" | "wheelPopover" | "wheelView" | "yearColumn" | "monthColumn" | "liveRegion";

export declare const datePickerVariantMap: DatePickerVariantMap;

export declare const datePicker: ((
  props?: DatePickerVariantProps,
) => Readonly<Record<DatePickerSlotName, string>>) & {
  splitVariantProps: <T extends DatePickerVariantProps>(
    props: T,
  ) => [DatePickerVariantProps, Omit<T, keyof DatePickerVariantProps>];
}