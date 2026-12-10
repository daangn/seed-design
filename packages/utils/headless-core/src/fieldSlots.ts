export interface FieldSlotsInput {
  label?: unknown;
  indicator?: unknown;
  description?: unknown;
  errorMessage?: unknown;
  invalid?: boolean;
  characterCount?: boolean;
}

/**
 * `"assistive"`: 화면에서는 오류 메시지가 설명을 대신합니다. 플랫폼이 지원하면 설명을 보조 기술에만
 * 렌더링하고(예: 웹의 `VisuallyHidden`), 지원하지 않으면 렌더링하지 않습니다.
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
 * 렌더링할 Field 파트를 정합니다. `null`, `undefined`, `false`, `""`는 없는 것으로 봅니다.
 * 오류 메시지는 `invalid`가 `true`인 동안에만 보입니다.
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
