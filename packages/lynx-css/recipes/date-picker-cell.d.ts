declare interface DatePickerCellVariant {
  /**
  * @default "none"
  */
  rangeBackground: "none" | "full" | "start" | "end";
/**
  * @default "none"
  */
  visual: "none" | "today" | "selected" | "readOnly";
/**
  * @default "default"
  */
  tone: "default" | "inverse" | "disabled";
/**
  * @default false
  */
  strikethrough: boolean;
/**
  * @default false
  */
  interactive: boolean;
/**
  * @default false
  */
  pressed: boolean;
}

declare type DatePickerCellVariantMap = {
  [key in keyof DatePickerCellVariant]: Array<DatePickerCellVariant[key]>;
};

export declare type DatePickerCellVariantProps = Partial<DatePickerCellVariant>;

export declare type DatePickerCellSlotName = "root" | "rangeBackground" | "visual" | "pressedOverlay" | "content" | "day" | "dayText";

export declare const datePickerCellVariantMap: DatePickerCellVariantMap;

export declare const datePickerCell: ((
  props?: DatePickerCellVariantProps,
) => Readonly<Record<DatePickerCellSlotName, string>>) & {
  splitVariantProps: <T extends DatePickerCellVariantProps>(
    props: T,
  ) => [DatePickerCellVariantProps, Omit<T, keyof DatePickerCellVariantProps>];
}

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export declare const datePickerCellSeedTagSpec: {
  readonly name: "DatePickerCell";
  readonly axes: readonly [];
  readonly defaults: {};
};
