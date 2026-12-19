/** @internal */
export type QuantityPickerLoading =
  | boolean
  | {
      readonly decrement?: boolean;
      readonly increment?: boolean;
    };

/** @internal */
export interface QuantityPickerLoadingState {
  readonly decrement: boolean;
  readonly increment: boolean;
}

/** @internal */
export interface QuantityPickerValidationOptions {
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  readonly value?: number;
  readonly defaultValue?: number;
}

/** @internal */
export interface QuantityPickerStateInput {
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly removable?: boolean;
  readonly loading?: QuantityPickerLoading;
}

/** @internal */
export interface QuantityPickerResolvedState {
  readonly isAtMin: boolean;
  readonly isAtMax: boolean;
  readonly isRemoveButton: boolean;
  readonly decrementLoading: boolean;
  readonly incrementLoading: boolean;
  readonly decrementDisabled: boolean;
  readonly incrementDisabled: boolean;
  readonly decrementBlocked: boolean;
  readonly incrementBlocked: boolean;
}

/** @internal */
export type QuantityPickerStepAction = "increment" | "decrement";

/** @internal */
export type QuantityPickerStepResult =
  | { readonly type: "change"; readonly value: number }
  | { readonly type: "remove" }
  | { readonly type: "noop" };

function assertSafeInteger(value: number | undefined, name: string): asserts value is number {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`QuantityPicker: ${name} must be a safe integer.`);
  }
}

/** @internal */
export function validateQuantityPickerOptions({
  min,
  max,
  step = 1,
  value,
  defaultValue,
}: QuantityPickerValidationOptions): void {
  assertSafeInteger(min, "min");
  assertSafeInteger(max, "max");
  assertSafeInteger(step, "step");

  if (min > max) {
    throw new RangeError("QuantityPicker: min must be less than or equal to max.");
  }

  if (step < 1) {
    throw new RangeError("QuantityPicker: step must be at least 1.");
  }

  if (value !== undefined) {
    assertSafeInteger(value, "value");

    if (value < min || value > max) {
      throw new RangeError("QuantityPicker: value must be between min and max.");
    }
  }

  if (defaultValue !== undefined) {
    assertSafeInteger(defaultValue, "defaultValue");

    if (defaultValue < min || defaultValue > max) {
      throw new RangeError("QuantityPicker: defaultValue must be between min and max.");
    }
  }
}

/** @internal */
export function resolveQuantityLoadingState(
  loading: QuantityPickerLoading | undefined,
): QuantityPickerLoadingState {
  if (loading === true) {
    return { decrement: true, increment: true };
  }

  if (typeof loading === "object" && loading !== null) {
    return {
      decrement: loading.decrement ?? false,
      increment: loading.increment ?? false,
    };
  }

  return { decrement: false, increment: false };
}

/** @internal */
export function resolveQuantityPickerState(
  input: QuantityPickerStateInput,
): QuantityPickerResolvedState {
  const { value, min, max, disabled = false, readOnly = false, removable = false, loading } = input;

  const isAtMin = value <= min;
  const isAtMax = value >= max;
  const isRemoveButton = removable && isAtMin;
  const loadingState = resolveQuantityLoadingState(loading);

  const decrementDisabled = disabled || (!isRemoveButton && isAtMin);
  const incrementDisabled = disabled || isAtMax;
  const decrementBlocked = decrementDisabled || readOnly || loadingState.decrement;
  const incrementBlocked = incrementDisabled || readOnly || loadingState.increment;

  return {
    isAtMin,
    isAtMax,
    isRemoveButton,
    decrementLoading: loadingState.decrement,
    incrementLoading: loadingState.increment,
    decrementDisabled,
    incrementDisabled,
    decrementBlocked,
    incrementBlocked,
  };
}

/** @internal */
export function stepQuantityPicker(
  input: QuantityPickerStateInput & { readonly step?: number },
  action: QuantityPickerStepAction,
): QuantityPickerStepResult {
  const { value, min, max, step = 1 } = input;
  const state = resolveQuantityPickerState(input);

  if (action === "increment") {
    if (state.incrementBlocked) return { type: "noop" };
    return { type: "change", value: Math.min(value + step, max) };
  }

  if (state.decrementBlocked) return { type: "noop" };
  if (state.isRemoveButton) return { type: "remove" };
  return { type: "change", value: Math.max(value - step, min) };
}
