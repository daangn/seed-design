import { createValue } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export type QuantityPickerPrimitiveLoading =
  | boolean
  | {
      decrement?: boolean;
      increment?: boolean;
    };

/** @internal */
export interface QuantityPickerPrimitiveOptions {
  value?: number;
  /** Falls back to `min`. */
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min: number;
  max: number;
  /** @default 1 */
  step?: number;
  disabled?: boolean;
  invalid?: boolean;
  readOnly?: boolean;
  loading?: QuantityPickerPrimitiveLoading;
  /** Turns decrement at `min` into remove. */
  removable?: boolean;
  onRemove?: () => void;
}

/** @internal */
export interface QuantityPickerPrimitiveState {
  value: number;
}

/** @internal */
export interface QuantityPickerRootSlotState {
  value: number;
  isAtMin: boolean;
  isAtMax: boolean;
  /** `removable` and `value` is `min`: decrement calls `onRemove` instead of changing the value. */
  isRemoveButton: boolean;
  disabled: boolean;
  invalid: boolean;
  readOnly: boolean;
  /** `disabled`, `readOnly`, or at `min` without remove. Excludes loading. */
  decrementDisabled: boolean;
  /** `disabled`, `readOnly`, or at `max`. Excludes loading. */
  incrementDisabled: boolean;
  decrementLoading: boolean;
  incrementLoading: boolean;
}

/** @internal */
export interface QuantityPickerButtonSlotState {
  /** Excludes loading. */
  disabled: boolean;
  loading: boolean;
  isRemoveButton: boolean;
}

function assertSafeInteger(value: number | undefined, name: string): asserts value is number {
  if (!Number.isSafeInteger(value)) {
    throw new Error(`QuantityPicker: ${name} must be a safe integer.`);
  }
}

/**
 * Throws when the range, step, or value options are invalid.
 * @internal
 */
export function assertQuantityPickerOptions(options: QuantityPickerPrimitiveOptions): void {
  const { defaultValue, max, min, step = 1, value } = options;

  assertSafeInteger(min, "min");
  assertSafeInteger(max, "max");
  assertSafeInteger(step, "step");

  if (min > max) {
    throw new Error("QuantityPicker: min must be less than or equal to max.");
  }

  if (step <= 0) {
    throw new Error("QuantityPicker: step must be greater than 0.");
  }

  for (const [name, candidate] of [
    ["value", value],
    ["defaultValue", defaultValue],
  ] as const) {
    if (candidate === undefined) continue;

    assertSafeInteger(candidate, name);

    if (candidate < min || candidate > max) {
      throw new Error(`QuantityPicker: ${name} must be between min and max.`);
    }
  }
}

const rootSlot = (
  state: QuantityPickerPrimitiveState,
  options: QuantityPickerPrimitiveOptions,
): QuantityPickerRootSlotState => {
  const { value } = state;

  const {
    min,
    max,
    disabled = false,
    invalid = false,
    readOnly = false,
    removable = false,
    loading,
  } = options;

  const isAtMin = value === min;
  const isAtMax = value === max;
  const isRemoveButton = removable && isAtMin;
  const allLoading = loading === true;
  const partialLoading = typeof loading === "object" ? loading : undefined;

  return {
    value,
    isAtMin,
    isAtMax,
    isRemoveButton,
    disabled,
    invalid,
    readOnly,
    decrementDisabled: disabled || readOnly || (!isRemoveButton && isAtMin),
    incrementDisabled: disabled || readOnly || isAtMax,
    decrementLoading: allLoading || (partialLoading?.decrement ?? false),
    incrementLoading: allLoading || (partialLoading?.increment ?? false),
  };
};

/** @internal */
export const quantityPickerPrimitive = /*#__PURE__*/ (() =>
  primitive<QuantityPickerPrimitiveOptions>("quantity-picker")
    .use(
      createValue("value", {
        defaultValue: (options) => options.defaultValue ?? options.min,
        fallback: 0,
      }),
    )
    .define({
      api: ({ value }, { get, options }) => {
        const current = () => rootSlot(get(), options());

        /** Programmatic path. Clamps to `min`–`max` without snapping to `step`; ignores blocking. */
        const setValue = (next: number) => {
          const { min, max } = options();
          return value.set(Math.min(max, Math.max(min, next)));
        };

        /** Calls `onRemove` without changing the value. No-op while decrement is blocked. */
        const remove = () => {
          const state = current();
          if (state.decrementDisabled || state.decrementLoading) return false;
          options().onRemove?.();
          return true;
        };

        return {
          setValue,
          remove,
          /** User input path. Adds `step` and stops at `max`. No-op while blocked. */
          increment: () => {
            const state = current();
            if (state.incrementDisabled || state.incrementLoading) return false;
            return setValue(state.value + (options().step ?? 1));
          },
          /** User input path. Subtracts `step` and stops at `min`, or removes at `min` when removable. */
          decrement: () => {
            const state = current();
            if (state.isRemoveButton) return remove();
            if (state.decrementDisabled || state.decrementLoading) return false;
            return setValue(state.value - (options().step ?? 1));
          },
        };
      },
      slots: {
        root: rootSlot,
        decrement: (state, options): QuantityPickerButtonSlotState => {
          const root = rootSlot(state, options);

          return {
            disabled: root.decrementDisabled,
            loading: root.decrementLoading,
            isRemoveButton: root.isRemoveButton,
          };
        },
        increment: (state, options): QuantityPickerButtonSlotState => {
          const root = rootSlot(state, options);

          return {
            disabled: root.incrementDisabled,
            loading: root.incrementLoading,
            isRemoveButton: false,
          };
        },
      },
    }))();
