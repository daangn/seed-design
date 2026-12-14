import { createChoice } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface WheelPickerItem {
  value: string;
}

/** @internal */
export interface WheelPickerValueChangeDetails {
  /** Steps from the previously settled item to the new one; positive toward later items. */
  stepDelta: number;
}

/** @internal */
export interface WheelPickerPrimitiveOptions {
  /** Values must be unique. Pass the same array while the items stay the same. */
  items: readonly WheelPickerItem[];
  value?: string;
  /** Falls back to the first item when it is not one of `items`. */
  defaultValue?: string;
  onValueChange?: (value: string, details: WheelPickerValueChangeDetails) => void;
  disabled?: boolean;
  readOnly?: boolean;
}

/** @internal */
export interface WheelPickerPrimitiveState {
  value: string | undefined;
}

/** @internal */
export interface WheelPickerColumnSlotState {
  /** Index of the value in `items`, or `0` when the value is not one of them. */
  index: number;
  /** `true` while `disabled` or without items. */
  disabled: boolean;
  readOnly: boolean;
}

function indexOf(items: readonly WheelPickerItem[], value: string | undefined) {
  return Math.max(
    items.findIndex((item) => item.value === value),
    0,
  );
}

/**
 * Accessible text of the current item: `getValueText`, then `ariaLabel`, then a string or number
 * `label`, then the value.
 * @internal
 */
export function getWheelPickerValueText(
  item: { value: string; label?: unknown; ariaLabel?: string } | undefined,
  getValueText?: (value: string) => string,
): string | undefined {
  if (item === undefined) return undefined;

  return (
    getValueText?.(item.value) ??
    item.ariaLabel ??
    (typeof item.label === "string" || typeof item.label === "number"
      ? String(item.label)
      : item.value)
  );
}

/**
 * Value of one wheel picker column. Scrolling stays platform input handling: a locked column may
 * still move visually, but `settle` rejects the value.
 * @internal
 */
export const wheelPickerPrimitive = /*#__PURE__*/ (() =>
  primitive<WheelPickerPrimitiveOptions>("wheel-picker")
    .use(
      createChoice("value", {
        defaultValue: ({ items, defaultValue }) =>
          items.some((item) => item.value === defaultValue) ? defaultValue : items[0]?.value,
      }),
    )
    .define({
      api: ({ value }, { options }) => ({
        /**
         * User input path: the column came to rest on `index`. Does nothing while `disabled` or
         * `readOnly`, for an index outside `items`, or when the item is already the value.
         */
        settle: (index: number, details: WheelPickerValueChangeDetails) => {
          const { items, disabled, readOnly } = options();
          const item = items[index];
          if (disabled || readOnly || item === undefined) return false;
          if (index === indexOf(items, value.get())) return false;
          return value.select(item.value, details);
        },
      }),
      slots: {
        column: (state, options): WheelPickerColumnSlotState => ({
          index: indexOf(options.items, state.value),
          disabled: (options.disabled ?? false) || options.items.length === 0,
          readOnly: options.readOnly ?? false,
        }),
      },
    }))();
