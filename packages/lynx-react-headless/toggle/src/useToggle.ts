import { useCallback } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { togglePrimitive } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { UsePressTapReturn } from "@seed-design/lynx-react-use-press-tap";

export interface UseToggleStateProps {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
}

type ViewProps = IntrinsicElements["view"];

type MainThreadTouchProps = Pick<
  ViewProps,
  "main-thread:bindtouchstart" | "main-thread:bindtouchend" | "main-thread:bindtouchcancel"
>;

export interface UseToggleProps extends UseToggleStateProps, MainThreadTouchProps {
  /**
   * Whether the toggle is disabled. When `true`, blocks tap, `main-thread:bindtap`, and pressed state,
   * and sets `accessibility-traits` to `"disabled"`.
   * @default false
   */
  disabled?: boolean;
  /** User tap handler. Runs before the pressed state transition when not disabled. */
  bindtap?: ViewProps["bindtap"];
  /** User Main Thread tap handler. Not invoked while disabled. */
  "main-thread:bindtap"?: ViewProps["main-thread:bindtap"];
}

export type UseToggleReturn = ReturnType<typeof useToggle>;

const toggleParts = createLynxParts(togglePrimitive, {
  root: {
    press: {
      onPress: ({ api }) => {
        api.toggle();
      },
      disabled: (state) => state.disabled,
    },
    native: (state) => ({
      "accessibility-element": true,
      "accessibility-traits": state.disabled ? ("disabled" as const) : ("button" as const),
      "accessibility-role-description": "toggle button",
      "accessibility-value": state.pressed ? "pressed" : "not pressed",
    }),
  },
});

/**
 * @platform Lynx
 *
 * Headless hook combining toggle (`pressed`) state and tap interaction.
 * Visual state is passed as recipe variants by consumers (`lynx-react`) via `pressed` and `active`.
 */
export function useToggle(props: UseToggleProps) {
  const { pressed, defaultPressed, onPressedChange, disabled, ...partProps } = props;

  const root = toggleParts.useRoot({
    pressed,
    defaultPressed,
    onPressedChange,
    disabled,
  });

  const {
    state,
    interaction: { pressed: active },
    props: rootProps,
  } = toggleParts.usePart("root", root, partProps);

  const toggle = useCallback(() => {
    "background only";
    root.api.setPressed(!root.instance.get().pressed);
  }, [root.api, root.instance]);

  return {
    /** Toggle on/off state. */
    pressed: state.pressed,
    /** Flips the pressed state (`rootProps` handles blocking while disabled). */
    toggle,
    disabled: state.disabled,
    /** `true` while being pressed (for visual press feedback). */
    active,
    /**
     * Spread onto the toggle root `<view>`. When not disabled, runs user `bindtap` before toggling.
     * Consumer `main-thread:bindtouch*` handlers are composed with pressed state updates.
     * Later accessibility props override defaults.
     */
    rootProps: {
      ...(rootProps as Omit<UsePressTapReturn, "pressed">),
      "accessibility-element": true,
      "accessibility-traits": state.disabled ? ("disabled" as const) : ("button" as const),
      "accessibility-role-description": "toggle button",
      "accessibility-value": state.pressed ? "pressed" : "not pressed",
    },
  };
}
