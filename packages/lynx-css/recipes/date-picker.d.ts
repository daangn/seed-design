declare interface DatePickerVariant {
  /**
  * @default "month"
  */
  visibleRange: "month" | "week" | "twoWeeks";
/**
  * @default false
  */
  wheelOpen: boolean;
/**
  * @default "none"
  */
  viewEnter: "none" | "next" | "previous" | "fade";
/**
  * @default false
  */
  wheelPositioned: boolean;
}

declare type DatePickerVariantMap = {
  [key in keyof DatePickerVariant]: Array<DatePickerVariant[key]>;
};

export declare type DatePickerVariantProps = Partial<DatePickerVariant>;

export declare type DatePickerSlotName = "root" | "header" | "headerLabel" | "headerLabelText" | "headerChevron" | "navigation" | "calendar" | "weekdayRow" | "weekday" | "weekdayText" | "weekRow" | "emptyCell" | "wheelContainer" | "wheelPositioner" | "wheelPopover";

export declare const datePickerVariantMap: DatePickerVariantMap;

export declare const datePicker: ((
  props?: DatePickerVariantProps,
) => Readonly<Record<DatePickerSlotName, string>>) & {
  splitVariantProps: <T extends DatePickerVariantProps>(
    props: T,
  ) => [DatePickerVariantProps, Omit<T, keyof DatePickerVariantProps>];
}

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export declare const datePickerSeedTagSpec: {
  readonly name: "DatePicker";
  readonly axes: readonly [];
  readonly defaults: {};
};
