export interface FieldSlotsInput {
  label?: unknown;
  indicator?: unknown;
  description?: unknown;
  errorMessage?: unknown;
  invalid?: boolean;
  characterCount?: boolean;
}

/**
 * `"assistive"`: the error message replaces the description on screen. Render the description
 * only for assistive technology where the platform supports it (e.g. `VisuallyHidden` on the web);
 * otherwise skip it.
 */
export type FieldDescriptionSlot = "visible" | "assistive" | "none";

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
 * Decides which Field parts to render. `null`, `undefined`, `false` and `""` count as absent.
 * The error message is shown only while `invalid` is `true`.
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
