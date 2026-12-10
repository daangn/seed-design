import { useMemo, useRef, useState, type RefObject } from "@lynx-js/react";
import type { NodesRef } from "@lynx-js/types";

export interface UseFieldProps {
  /**
   * @default false
   */
  required?: boolean;

  /**
   * @default false
   */
  disabled?: boolean;

  /**
   * @default false
   */
  readOnly?: boolean;

  /**
   * @default false
   */
  invalid?: boolean;
}

export interface UseFieldReturn {
  /**
   * Ref to the native `<view>` rendered by `FieldRoot`.
   * Use it when an input consumer needs to measure the whole Field area, e.g. for keyboard avoidance.
   */
  rootRef: RefObject<NodesRef | null>;
  required: boolean;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;

  /** Focus state reported by a descendant input through `setFocused`. Field does not observe focus itself. */
  focused: boolean;

  /**
   * Called by an input consumer on native focus and blur. The function identity is stable.
   * If a focused input unmounts without a blur, the consumer must reset it to `false`.
   */
  setFocused: (focused: boolean) => void;
}

/**
 * @platform Lynx
 *
 * Creates Field state and the native root ref. Does not own the input value.
 *
 * Differences from React `@seed-design/react-field`:
 * - No `name`, DOM id or `aria-*` linking, and no prop getters such as `inputProps` or `labelProps`.
 *   Lynx has no native form submission model and no id-based accessibility linking.
 * - No pointer states such as hover, active or focus-visible.
 * - `rootRef` is Lynx-only. React `refs` is a different contract that detects whether parts such as Label render.
 */
export function useField(props: UseFieldProps = {}): UseFieldReturn {
  const { required = false, disabled = false, readOnly = false, invalid = false } = props;
  const rootRef = useRef<NodesRef | null>(null);
  const [focused, setFocused] = useState(false);

  return useMemo(
    () => ({ rootRef, required, disabled, readOnly, invalid, focused, setFocused }),
    [required, disabled, readOnly, invalid, focused],
  );
}
