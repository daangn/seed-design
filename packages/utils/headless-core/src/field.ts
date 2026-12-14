import { createToggle } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface FieldStateInput {
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  required?: boolean;
}

/** @internal */
export function inheritField(
  field: FieldStateInput | null | undefined,
  props: FieldStateInput,
): Required<FieldStateInput> {
  return {
    disabled: Boolean(props.disabled || field?.disabled),
    readOnly: Boolean(props.readOnly || field?.readOnly),
    invalid: props.invalid ?? field?.invalid ?? false,
    required: props.required ?? field?.required ?? false,
  };
}

/**
 * A `focused` cell that no option controls or observes. The platform reports focus through the
 * primitive api.
 * @internal
 */
export function createFocused<Options>() {
  return createToggle<"focused", Options>("focused", {
    value: () => undefined,
    defaultValue: () => false,
    onChange: () => undefined,
  });
}

/** @internal */
export interface FieldPrimitiveOptions extends FieldStateInput {}

/** @internal */
export interface FieldPrimitiveState {
  /** Whether a control inside the Field holds focus, as the platform reports it. */
  focused: boolean;
}

/**
 * Pass it to `inheritField` as the `field` argument of a control inside the Field.
 * @internal
 */
export interface FieldSlotState extends Required<FieldStateInput> {
  focused: boolean;
}

const fieldSlot = (state: FieldPrimitiveState, options: FieldPrimitiveOptions): FieldSlotState => ({
  disabled: options.disabled ?? false,
  readOnly: options.readOnly ?? false,
  invalid: options.invalid ?? false,
  required: options.required ?? false,
  focused: state.focused,
});

/** @internal */
export const fieldPrimitive = /*#__PURE__*/ (() =>
  primitive<FieldPrimitiveOptions>("field")
    .use(createFocused<FieldPrimitiveOptions>())
    .define({
      api: ({ focused }) => ({
        /** Called by the control inside the Field on focus and blur. */
        setFocused: focused.set,
      }),
      slots: { root: fieldSlot, label: fieldSlot, description: fieldSlot, errorMessage: fieldSlot },
    }))();
