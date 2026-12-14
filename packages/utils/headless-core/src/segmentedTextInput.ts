import { createValue } from "./behaviors";
import { primitive } from "./compose";
import { createFocused, inheritField, type FieldStateInput } from "./field";
import {
  planDistribution,
  type DistributionPlan,
  type PlanDistributionOptions,
} from "./segmentedInput";

/** @internal */
export interface SegmentedTextInputPrimitiveOptions extends FieldStateInput {
  /** Values of the input segments in order. */
  value?: string[];
  /** @default [] */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** The enclosing Field, merged with the own flags through `inheritField`. Pass a stable object. */
  field?: FieldStateInput | null;
}

/** @internal */
export interface SegmentedTextInputPrimitiveState {
  value: string[];
  /** Whether any input segment holds focus. */
  focused: boolean;
}

/** @internal */
export interface SegmentedTextInputRootSlotState extends Required<FieldStateInput> {
  focused: boolean;
}

/**
 * The slot key is the index of the input segment.
 * @internal
 */
export interface SegmentedTextInputSegmentSlotState extends SegmentedTextInputRootSlotState {
  /** `""` for a segment the value does not reach. */
  value: string;
  empty: boolean;
}

const EMPTY: string[] = [];

const rootSlot = (
  state: SegmentedTextInputPrimitiveState,
  options: SegmentedTextInputPrimitiveOptions,
): SegmentedTextInputRootSlotState => ({
  ...inheritField(options.field, options),
  focused: state.focused,
});

/** @internal */
export const segmentedTextInputPrimitive = /*#__PURE__*/ (() =>
  primitive<SegmentedTextInputPrimitiveOptions>("segmented-text-input")
    .use(createValue("value", { fallback: EMPTY }))
    .use(createFocused<SegmentedTextInputPrimitiveOptions>())
    .define({
      api: ({ value, focused }) => {
        /**
         * Applies `updates`, keyed by segment index, to a value padded with `""` to `count`
         * segments. A missing entry equals `""`, so an update that only pads changes nothing.
         * Returns whether the value changed.
         */
        const setSegmentValues = (updates: Record<number, string>, count: number) => {
          const current = value.get();

          const next = Array.from(
            { length: Math.max(count, current.length) },
            (_, i) => updates[i] ?? current[i] ?? "",
          );

          if (next.every((segment, i) => segment === (current[i] ?? ""))) return false;
          return value.set(next);
        };

        return {
          setSegmentValues,
          /**
           * Fills segments from `startIndex` with `text` through `planDistribution`. Returns the
           * plan so the platform moves focus to `focusIndex`.
           */
          distribute: (input: PlanDistributionOptions): DistributionPlan => {
            const plan = planDistribution(input);
            setSegmentValues(plan.updates, input.lengths.length);
            return plan;
          },
          setFocused: focused.set,
        };
      },
      slots: {
        root: rootSlot,
        segment: (state, options, key): SegmentedTextInputSegmentSlotState => {
          const segment = state.value[Number(key)] ?? "";
          return { ...rootSlot(state, options), value: segment, empty: segment === "" };
        },
      },
    }))();
