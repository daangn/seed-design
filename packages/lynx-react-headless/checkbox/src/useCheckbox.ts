import { useMemo } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { checkboxPrimitive, inheritField } from "@seed-design/headless-core";
import { useFieldContext } from "@seed-design/lynx-react-field";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { UsePressTapReturn } from "@seed-design/lynx-react-use-press-tap";

type ViewProps = IntrinsicElements["view"];

type CheckboxAccessibilityProps = Pick<
  ViewProps,
  | "accessibility-element"
  | "accessibility-role-description"
  | "accessibility-traits"
  | "accessibility-value"
>;

export interface UseCheckboxStateProps {
  /** Controlled checked state. When set, pressing only invokes `onCheckedChange`. */
  checked?: boolean;

  /**
   * Initial checked state for uncontrolled usage.
   * @default false
   */
  defaultChecked?: boolean;

  onCheckedChange?: (checked: boolean) => void;

  /**
   * Partially checked state. Pressing transitions to `!checked`; clearing indeterminate is handled by the parent.
   * @default false
   */
  indeterminate?: boolean;
}

export interface UseCheckboxProps
  extends
    UseCheckboxStateProps,
    CheckboxAccessibilityProps,
    Pick<
      ViewProps,
      "main-thread:bindtouchstart" | "main-thread:bindtouchend" | "main-thread:bindtouchcancel"
    > {
  /**
   * When `true`, blocks press, user tap handlers, and `onCheckedChange`, and defaults
   * `accessibility-traits` to `"disabled"`. Inherits from the enclosing `FieldRoot` via `inheritField`.
   * @default false
   */
  disabled?: boolean;

  /** User tap handler. Runs before the checked state changes unless disabled. */
  bindtap?: ViewProps["bindtap"];

  /** Included in `rootProps` only when not disabled. */
  "main-thread:bindtap"?: ViewProps["main-thread:bindtap"];

  /**
   * Main Thread reaction to the press decision behind `pressed`, such as Scale Feedback's
   * `mainThreadOnPressedChange`.
   */
  mainThreadOnPressedChange?: (pressed: boolean) => void;
}

export interface UseCheckboxReturn {
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  /**
   * `true` while pressed. Inside scroll containers it waits for the press delay, turns off when
   * scrolling starts, and shows briefly for a short tap. Always `false` when `disabled`.
   */
  pressed: boolean;
  /** Updates the checked state. When controlled, only invokes `onCheckedChange`. */
  setChecked: (checked: boolean) => void;
  /**
   * Spread onto the root native view. Default accessibility props do not override user-supplied values.
   * `accessibility-value` defaults to `"mixed"` when indeterminate, otherwise `"checked"` or `"not checked"`.
   */
  rootProps: CheckboxAccessibilityProps & Omit<UsePressTapReturn, "pressed">;
}

const checkboxParts = createLynxParts(checkboxPrimitive, {
  root: {
    press: {
      onPress: ({ api }) => {
        api.toggle();
      },
      disabled: (state) => state.disabled,
    },
    native: (state) => ({
      "accessibility-element": true,
      "accessibility-role-description": "checkbox",
      "accessibility-traits": state.disabled ? "disabled" : undefined,
      "accessibility-value": state.indeterminate
        ? "mixed"
        : state.checked
          ? "checked"
          : "not checked",
    }),
  },
});

/**
 * @platform Lynx
 *
 * Headless hook providing checked, indeterminate, disabled, press, and default accessibility
 * props for Checkbox. Unlike web `@seed-design/react-checkbox`, there is no form submission
 * model, so no hidden input is created.
 */
export function useCheckbox(props: UseCheckboxProps = {}): UseCheckboxReturn {
  const {
    checked,
    defaultChecked,
    onCheckedChange,
    indeterminate,
    disabled,
    mainThreadOnPressedChange,
    ...partProps
  } = props;

  const fieldState = inheritField(useFieldContext({ strict: false }), { disabled });

  const root = checkboxParts.useRoot({
    checked,
    defaultChecked,
    onCheckedChange,
    indeterminate,
    disabled: fieldState.disabled,
    invalid: fieldState.invalid,
    required: fieldState.required,
  });

  const {
    state,
    interaction: { pressed },
    props: rootProps,
  } = checkboxParts.usePart("root", root, partProps, { mainThreadOnPressedChange });

  const { setChecked } = root.api;

  return useMemo<UseCheckboxReturn>(
    () => ({
      checked: state.checked,
      indeterminate: state.indeterminate,
      disabled: state.disabled,
      pressed,
      setChecked,
      rootProps,
    }),
    [state.checked, state.indeterminate, state.disabled, pressed, setChecked, rootProps],
  );
}
