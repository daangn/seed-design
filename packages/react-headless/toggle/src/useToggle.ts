import { useCallback, useMemo } from "react";

import { ariaAttr, buttonProps, dataAttr, elementProps } from "@seed-design/dom-utils";
import { togglePrimitive, type ToggleSlotState } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";

const stateAttrs = (state: ToggleSlotState) => ({
  "data-pressed": dataAttr(state.pressed),
  "data-disabled": dataAttr(state.disabled),
});

const toggleParts = /*#__PURE__*/ (() =>
  createReactParts(togglePrimitive, {
    root: {
      attrs: (state, { api }) => ({
        ...stateAttrs(state),
        "aria-pressed": state.pressed,
        "aria-disabled": ariaAttr(state.disabled),
        onClick() {
          api.toggle();
        },
      }),
    },
  }))();

export interface UseToggleStateProps {
  pressed?: boolean;

  defaultPressed?: boolean;

  onPressedChange?: (pressed: boolean) => void;
}

function useToggleRoot(props: UseToggleStateProps & { disabled?: boolean }) {
  const root = toggleParts.useRoot({
    pressed: props.pressed,
    defaultPressed: props.defaultPressed,
    onPressedChange: props.onPressedChange,
    disabled: props.disabled,
  });

  const { api, instance } = root;

  const toggle = useCallback(() => {
    api.setPressed(!instance.get().pressed);
  }, [api, instance]);

  return { root, toggle };
}

export function useToggleState(props: UseToggleStateProps) {
  const { root, toggle } = useToggleRoot(props);

  const isPressed = root.state.pressed;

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
  const { root, toggle } = useToggleRoot(props);
  const rootPart = toggleParts.getPart("root", root);
  const stateProps = elementProps(stateAttrs(rootPart.state));

  return {
    pressed: rootPart.state.pressed,
    toggle,

    stateProps,
    rootProps: buttonProps({ ...stateProps, ...rootPart.props }),
  };
}
