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
