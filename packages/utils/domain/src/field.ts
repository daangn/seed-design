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

/** @internal */
export interface FieldSlotsInput {
  label?: unknown;
  indicator?: unknown;
  description?: unknown;
  errorMessage?: unknown;
  invalid?: boolean;
  characterCount?: boolean;
}

/**
 * `"assistive"`: visually replaced by the error message; platforms that support it render the
 * description for assistive technologies only (such as web `VisuallyHidden`), and others omit it.
 * @internal
 */
export type FieldDescriptionSlot = "visible" | "assistive" | "none";

/** @internal */
export interface FieldSlots {
  header: boolean;
  description: FieldDescriptionSlot;
  errorMessage: boolean;
  characterCount: boolean;
  footer: boolean;
}

function isPresent(value: unknown): boolean {
  return value != null && value !== false && value !== "";
}

function describe(present: boolean, errorMessage: boolean): FieldDescriptionSlot {
  if (!present) return "none";
  return errorMessage ? "assistive" : "visible";
}

/**
 * Decides which Field parts render. Treats `null`, `undefined`, `false`, and `""` as absent.
 * The error message renders only while `invalid` is `true`.
 * @internal
 */
export function resolveFieldSlots(input: FieldSlotsInput): FieldSlots {
  const errorMessage = input.invalid === true && isPresent(input.errorMessage);
  const description = describe(isPresent(input.description), errorMessage);
  const characterCount = input.characterCount === true;

  return {
    header: isPresent(input.label) || isPresent(input.indicator),
    description,
    errorMessage,
    characterCount,
    footer: description !== "none" || errorMessage || characterCount,
  };
}
