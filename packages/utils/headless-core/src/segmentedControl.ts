import { createChoice } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface SegmentedControlPrimitiveOptions {
  value?: string;
  defaultValue?: string;
  /** Never receives `undefined`; clearing the selection through `setValue` is not reported. */
  onValueChange?: (value: string) => void;
  disabled?: boolean;
}

/** @internal */
export interface SegmentedControlPrimitiveState {
  value: string | undefined;
}

/** @internal */
export interface SegmentedControlRootSlotState {
  value: string | undefined;
  disabled: boolean;
}

/** @internal */
export interface SegmentedControlItemSlotState {
  checked: boolean;
}

type ValueChangeCallback = NonNullable<SegmentedControlPrimitiveOptions["onValueChange"]>;

// Keyed by the user callback so the accessor returns the same reference for the same options.
const definedOnlyCallbacks = /*#__PURE__*/ new WeakMap<
  ValueChangeCallback,
  (value: string | undefined) => void
>();

function ignoreUndefined(callback: ValueChangeCallback | undefined) {
  if (!callback) return undefined;
  let wrapped = definedOnlyCallbacks.get(callback);

  if (!wrapped) {
    wrapped = (value) => {
      if (value !== undefined) callback(value);
    };

    definedOnlyCallbacks.set(callback, wrapped);
  }

  return wrapped;
}

/** @internal */
export const segmentedControlPrimitive = /*#__PURE__*/ (() =>
  primitive<SegmentedControlPrimitiveOptions>("segmented-control")
    // Item `disabled` is enforced by platform adapters because it is not a group option.
    .use(
      createChoice("value", {
        locked: (options) => options.disabled ?? false,
        onChange: (options) => ignoreUndefined(options.onValueChange),
      }),
    )
    .define({
      api: ({ value }) => ({
        /**
         * Programmatic path. Ignores `disabled`. `undefined` clears the selection. Returns `false` if
         * nothing changed.
         */
        setValue: (next: string | undefined) => {
          if (next !== undefined) return value.select(next);
          const current = value.get();
          return current === undefined ? false : value.deselect(current);
        },
        /** User input path. No-op while `disabled`; selecting the current value never deselects it. */
        select: value.toggle,
      }),
      slots: {
        root: (state, options): SegmentedControlRootSlotState => ({
          value: state.value,
          disabled: options.disabled ?? false,
        }),
        item: (state, _options, value): SegmentedControlItemSlotState => ({
          checked: state.value === value,
        }),
      },
    }))();
