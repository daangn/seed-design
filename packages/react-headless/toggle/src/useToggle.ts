import { useCallback, useMemo } from "react";

import { ariaAttr, buttonProps, dataAttr, elementProps } from "@seed-design/dom-utils";
import { togglePrimitive } from "@seed-design/headless-core";
import { usePrimitive } from "@seed-design/react-use-primitive";

export interface UseToggleStateProps {
  pressed?: boolean;

  defaultPressed?: boolean;

  onPressedChange?: (pressed: boolean) => void;
}

export function useToggleState(props: UseToggleStateProps) {
  const { state, api, instance } = usePrimitive(togglePrimitive, {
    pressed: props.pressed,
    defaultPressed: props.defaultPressed,
    onPressedChange: props.onPressedChange,
  });

  const isPressed = state.pressed;

  const toggle = useCallback(() => {
    api.setPressed(!instance.get().pressed);
  }, [api, instance]);

  return useMemo(
    () => ({
      isPressed,
      toggle,
    }),
    [isPressed, toggle],
  );
}

export interface UseToggleProps extends UseToggleStateProps {
  disabled?: boolean;
}

/** @internal */
export type UseToggleReturn = ReturnType<typeof useToggle>;

export function useToggle(props: UseToggleProps) {
  const { toggle, isPressed } = useToggleState(props);

  const stateProps = elementProps({
    "data-pressed": dataAttr(isPressed),
    "data-disabled": dataAttr(props.disabled),
  });

  return {
    pressed: isPressed,
    toggle,

    stateProps,
    rootProps: buttonProps({
      ...stateProps,
      "aria-pressed": isPressed ?? false,
      "aria-disabled": ariaAttr(props.disabled),
      onClick() {
        if (props.disabled) return;
        toggle();
      },
    }),
  };
}
