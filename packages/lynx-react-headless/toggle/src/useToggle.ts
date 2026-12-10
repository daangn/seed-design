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
   * 토글의 비활성화 여부입니다. `true`이면 tap·`main-thread:bindtap`·눌림 상태가 막히고
   * `accessibility-traits`가 `"disabled"`가 됩니다.
   * @default false
   */
  disabled?: boolean;
  /** 사용자 tap handler입니다. disabled가 아니면 pressed 전이보다 먼저 실행됩니다. */
  bindtap?: ViewProps["bindtap"];
  /** 사용자 Main Thread tap handler입니다. disabled인 동안에는 연결된 채로 호출되지 않습니다. */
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
 * Toggle(`pressed`) 상태와 tap 인터랙션을 묶는 headless 훅입니다.
 * 시각 상태는 소비 측(`lynx-react`)이 `pressed`·`active`를 recipe variant로 전달합니다.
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
