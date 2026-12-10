import { useMemo } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { inheritField, switchPrimitive } from "@seed-design/headless-core";
import { useFieldContext } from "@seed-design/lynx-react-field";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { UsePressTapReturn } from "@seed-design/lynx-react-use-press-tap";

type ViewProps = IntrinsicElements["view"];

export interface UseSwitchStateProps {
  /** Controlled checked state. When set, pressing only invokes `onCheckedChange`. */
  checked?: boolean;

  /**
   * Initial checked state when uncontrolled.
   * @default false
   */
  defaultChecked?: boolean;

  onCheckedChange?: (checked: boolean) => void;
}

export interface UseSwitchProps
  extends
    UseSwitchStateProps,
    Pick<
      ViewProps,
      "main-thread:bindtouchstart" | "main-thread:bindtouchend" | "main-thread:bindtouchcancel"
    > {
  /**
   * When `true`, blocks press, user tap handlers, and `onCheckedChange`,
   * and sets the default `accessibility-traits` to `"disabled"`.
   * Inherits from the enclosing `FieldRoot` via `inheritField`.
   * @default false
   */
  disabled?: boolean;

  /** User tap handler. Runs before the checked state transition when not disabled. */
  bindtap?: ViewProps["bindtap"];

  /** Included in `rootProps` only when not disabled. */
  "main-thread:bindtap"?: ViewProps["main-thread:bindtap"];
}

export type SwitchRootNativeProps = Pick<
  ViewProps,
  | "accessibility-element"
  | "accessibility-role-description"
  | "accessibility-traits"
  | "accessibility-value"
> &
  Omit<UsePressTapReturn, "pressed">;

export interface UseSwitchReturn {
  checked: boolean;
  disabled: boolean;
  /** `true` while pressed. Always `false` when `disabled`. */
  pressed: boolean;
  /** Updates the checked state. When controlled, only invokes `onCheckedChange`. */
  setChecked: (checked: boolean) => void;
  /**
   * Spread onto the root native view. Later accessibility props override defaults.
   * Consumer `main-thread:bindtouch*` handlers are composed with pressed state updates.
   */
  rootProps: SwitchRootNativeProps;
}

const switchParts = createLynxParts(switchPrimitive, {
  root: {
    press: {
      onPress: ({ api }) => {
        api.toggle();
      },
      disabled: (state) => state.disabled,
    },
    native: (state) => ({
      "accessibility-element": true,
      "accessibility-role-description": "switch",
      "accessibility-traits": state.disabled ? "disabled" : undefined,
      "accessibility-value": state.checked ? "checked" : "not checked",
    }),
  },
});

/**
 * @platform Lynx
 *
 * Headless hook providing checked/disabled state, press feedback, and accessibility defaults for Switch.
 * Unlike web `@seed-design/react-switch`, Lynx has no form submission model so no hidden input is rendered.
 */
export function useSwitch(props: UseSwitchProps = {}): UseSwitchReturn {
  const { checked, defaultChecked, onCheckedChange, disabled, ...partProps } = props;

  const fieldState = inheritField(useFieldContext({ strict: false }), { disabled });

  const root = switchParts.useRoot({
    checked,
    defaultChecked,
    onCheckedChange,
    disabled: fieldState.disabled,
    invalid: fieldState.invalid,
    required: fieldState.required,
  });

  const {
    state,
    interaction: { pressed },
    props: rootProps,
  } = switchParts.usePart("root", root, partProps);

  const { setChecked } = root.api;

  return useMemo<UseSwitchReturn>(
    () => ({
      checked: state.checked,
      disabled: state.disabled,
      pressed,
      setChecked,
      rootProps,
    }),
    [state.checked, state.disabled, pressed, setChecked, rootProps],
  );
}
