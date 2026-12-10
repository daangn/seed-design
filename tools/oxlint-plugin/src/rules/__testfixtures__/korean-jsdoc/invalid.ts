/** Whether the checkbox is checked. */
export const checked = false;

/**
 * Called when the value changes.
 * @param value next value
 */
export function onValueChange(value: string) {
  return value;
}

/**
 * @deprecated Use `onValueChange` instead.
 */
export const onChange = onValueChange;

export interface CheckboxProps {
  /**
   * Size of the control.
   * @default "medium"
   */
  size?: "medium" | "large";
  /**
   * @platform Lynx Root is the clip container.
   */
  platformNote?: boolean;
}

/** Exported below with a local specifier. */
const exportedLater = 1;

export { exportedLater };
