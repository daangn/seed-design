import { useCallback, useMemo, useRef, useState, type RefObject } from "@lynx-js/react";
import type { IntrinsicElements, NodesRef } from "@lynx-js/types";
import { inheritField } from "@seed-design/headless-core";
import { useFieldContext } from "@seed-design/lynx-react-field";

type ViewProps = IntrinsicElements["view"];

export interface UseTextFieldProps {
  value?: string;

  /**
   * @default ""
   */
  defaultValue?: string;

  /**
   * Called when the native input changes the value; skipped if unchanged.
   * In controlled mode, if the parent commits a different value, the native input is reverted to it.
   */
  onValueChange?: (value: string) => void;

  /**
   * Inherits from the enclosing `FieldRoot` via `inheritField` when omitted.
   * @default false
   */
  required?: boolean;

  /**
   * Inherits from `FieldRoot` via `inheritField`. Blocks value changes and keyboard-avoidance registration.
   * @default false
   */
  disabled?: boolean;

  /**
   * Inherits from `FieldRoot` via `inheritField`.
   * The input part renders `<text>` instead of a native input to disable focus, selection, and edit menus.
   * @default false
   */
  readOnly?: boolean;

  /**
   * Inherits from the enclosing `FieldRoot` via `inheritField` when omitted.
   * @default false
   */
  invalid?: boolean;

  /** Forwarded as the native `name` on the input part. */
  name?: string;

  /**
   * UTF-16 length cap enforced on the native input. Computed by `useTextFieldWithGraphemes` at the
   * grapheme limit and skipped during range replacement or composition.
   * When combined with the input part's `maxlength`, the smaller value wins.
   */
  nativeInsertionMaxLength?: number;
}

export interface UseTextFieldReturn {
  /** Ref to the native `<view>` rendered by `TextFieldRoot`, measured for keyboard avoidance. */
  rootRef: RefObject<NodesRef | null>;
  value: string;
  /** Whether `value` is controlled; determines if native input reverts to committed parent values. */
  controlled: boolean;
  nativeInsertionMaxLength?: number;
  required: boolean;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  name?: string;
  /** Focus state reported by the input part; follows `FieldRoot.focused` when inside a Field. */
  focused: boolean;
  /** Updates uncontrolled value and invokes `onValueChange` when changed. Referentially stable. */
  setValue: (value: string) => void;
  /** Updates focus state and notifies `FieldRoot`. Referentially stable. */
  setFocused: (focused: boolean) => void;
  /**
   * Registers a focus callback for Root tap and returns an unregister function.
   * Optional when state is constructed outside `useTextField`, in which case Root tap does not focus.
   */
  registerInputFocus?: (focus: () => void) => () => void;
}

/** Props spread onto the native `<view>` of `TextFieldRoot`. */
export interface TextFieldRootNativeProps {
  /**
   * Prevents tapping Root from blurring other inputs. Inherited by children, so input parts set `false`.
   */
  "ignore-focus": boolean;
  /** Focuses the registered input part when not disabled, readOnly, or already focused. */
  bindtap: NonNullable<ViewProps["bindtap"]>;
}

/**
 * @platform Lynx
 *
 * Manages TextField value, state, and Root native ref. Native input wiring lives in `useTextFieldInput`.
 *
 * Differences from React `@seed-design/react-text-field`:
 * - Inherits `required`, `disabled`, `readOnly`, and `invalid` from `FieldRoot` via `inheritField`
 *   and reports focus back to Field.
 * - No DOM data/aria `stateProps`/`rootProps` or hover/active/focus-visible states.
 * - Lynx native inputs have no value attribute, so controlled values are synced via `setValue` UI method.
 * - `rootProps` is spread onto the Root native view so tapping anywhere focuses the input.
 */
export function useTextField(props: UseTextFieldProps = {}): UseTextFieldReturn & {
  /** Spread onto Root native `<view>`; merges with consumer `bindtap` and yields to consumer `ignore-focus`. */
  rootProps: TextFieldRootNativeProps;
} {
  const {
    value: controlledValue,
    defaultValue = "",
    onValueChange,
    nativeInsertionMaxLength,
    name,
  } = props;

  const fieldContext = useFieldContext({ strict: false });
  const rootRef = useRef<NodesRef | null>(null);
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const [localFocused, setLocalFocused] = useState(false);
  const controlled = controlledValue !== undefined;
  const value = controlled ? controlledValue : uncontrolledValue;
  const { required, disabled, readOnly, invalid } = inheritField(fieldContext, props);
  const focused = fieldContext?.focused ?? localFocused;
  const valueRef = useRef(value);
  const controlledRef = useRef(controlled);
  const onValueChangeRef = useRef(onValueChange);
  const fieldContextRef = useRef(fieldContext);
  valueRef.current = value;
  controlledRef.current = controlled;
  onValueChangeRef.current = onValueChange;
  fieldContextRef.current = fieldContext;

  const setFocused = useCallback((nextFocused: boolean) => {
    "background only";

    setLocalFocused(nextFocused);
    fieldContextRef.current?.setFocused(nextFocused);
  }, []);

  const setValue = useCallback((nextValue: string) => {
    "background only";

    if (!controlledRef.current) {
      setUncontrolledValue(nextValue);
    }

    if (nextValue !== valueRef.current) {
      onValueChangeRef.current?.(nextValue);
    }
  }, []);

  const inputFocusRef = useRef<(() => void) | null>(null);

  const registerInputFocus = useCallback((focus: () => void) => {
    inputFocusRef.current = focus;

    return () => {
      if (inputFocusRef.current === focus) inputFocusRef.current = null;
    };
  }, []);

  // Taps on the input bubble to Root, providing fallback focus on devices where native tap does not focus.
  const handleRootTap = useCallback(() => {
    "background only";

    if (disabled || readOnly || localFocused) return;
    inputFocusRef.current?.();
  }, [disabled, readOnly, localFocused]);

  const rootProps = useMemo<TextFieldRootNativeProps>(
    () => ({ "ignore-focus": true, bindtap: handleRootTap }),
    [handleRootTap],
  );

  return useMemo(
    () => ({
      rootRef,
      value,
      controlled,
      nativeInsertionMaxLength,
      required,
      disabled,
      readOnly,
      invalid,
      name,
      focused,
      setValue,
      setFocused,
      registerInputFocus,
      rootProps,
    }),
    [
      value,
      controlled,
      nativeInsertionMaxLength,
      required,
      disabled,
      readOnly,
      invalid,
      name,
      focused,
      setValue,
      setFocused,
      registerInputFocus,
      rootProps,
    ],
  );
}
