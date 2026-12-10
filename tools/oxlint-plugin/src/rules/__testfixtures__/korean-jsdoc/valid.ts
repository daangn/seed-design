// English line comment.
/* English block comment. */

/** 체크 여부 */
export const checked = false;

/**
 * 값이 바뀔 때 호출한다. 다음 값은 `value`로 받는다.
 * @param value 다음 값
 * @returns 받은 값
 */
export function onValueChange(value: string) {
  /** Local helpers inside function bodies are not public. */
  const local = value;
  return local;
}

/**
 * @deprecated `onValueChange`를 쓴다.
 */
export const onChange = onValueChange;

/** `aria-label` */
export const ariaLabel = "label";

/** https://example.com/spec */
export const specUrl = "https://example.com/spec";

export interface CheckboxProps {
  /**
   * 컨트롤 크기
   * @default "medium"
   */
  size?: "medium" | "large";
  /** @platform Lynx Root는 clip 컨테이너입니다. */
  platformNote?: boolean;
  /** @internal Internal members may stay in English. */
  internalMember?: boolean;
}

/**
 * {@link onValueChange}와 같다.
 * @example
 * ```tsx
 * <Checkbox checked onCheckedChange={setChecked} />
 * ```
 */
export const alias = onValueChange;

/** @param value */
export function withParamNameOnly(value: string) {
  return value;
}

/** Not exported, so it is not public. */
const notExported = 1;

/**
 * Internal exports stay in English.
 * @internal
 */
export interface InternalState {
  /** Members of internal declarations stay in English too. */
  value: number;
}

export const usesLocal = notExported;
