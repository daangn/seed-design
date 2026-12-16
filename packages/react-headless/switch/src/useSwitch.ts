import { useCallback, useState } from "react";
import type * as React from "react";

import {
  dataAttr,
  elementProps,
  inputProps,
  labelProps,
  visuallyHidden,
} from "@seed-design/dom-utils";
import { switchPrimitive, type SwitchSlotState } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { useSupports } from "@seed-design/react-supports";

type SetStateFn<T> = React.Dispatch<React.SetStateAction<T>>;

const stateAttrs = (state: SwitchSlotState) => ({
  "data-checked": dataAttr(state.checked),
  "data-disabled": dataAttr(state.disabled),
  "data-invalid": dataAttr(state.invalid),
  "data-required": dataAttr(state.required),
});

const switchParts = /*#__PURE__*/ (() =>
  createReactParts(switchPrimitive, {
    root: { attrs: stateAttrs },
    control: { attrs: (state) => ({ ...stateAttrs(state), "aria-hidden": true }) },
    thumb: { slot: "control", attrs: (state) => ({ ...stateAttrs(state), "aria-hidden": true }) },
    hiddenInput: {
      slot: "control",
      attrs: (state) => ({
        type: "checkbox",
        role: "switch",
        disabled: state.disabled,
        required: state.required,
        style: visuallyHidden,
        ...stateAttrs(state),
      }),
    },
  }))();

interface UseSwitchStateProps {
  checked?: boolean;

  defaultChecked?: boolean;

  onCheckedChange?: (checked: boolean) => void;
}

function useSwitchState(props: UseSwitchProps) {
  const root = switchParts.useRoot({
    checked: props.checked,
    defaultChecked: props.defaultChecked,
    onCheckedChange: props.onCheckedChange,
    disabled: props.disabled,
    invalid: props.invalid,
    required: props.required,
  });

  const { api, instance } = root;

  const isChecked = root.state.checked;

  const setIsChecked = useCallback<SetStateFn<boolean>>(
    (next) => {
      api.setChecked(typeof next === "function" ? next(instance.get().checked) : next);
    },
    [api, instance],
  );

  const [isHovered, setIsHovered] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isFocusVisible, setIsFocusVisible] = useState(false);

  return {
    root,
    isChecked,
    setIsChecked,
    isHovered,
    setIsHovered,
    isActive,
    setIsActive,
    isFocused,
    setIsFocused,
    isFocusVisible,
    setIsFocusVisible,
  };
}

export interface UseSwitchProps extends UseSwitchStateProps {
  disabled?: boolean;

  invalid?: boolean;

  required?: boolean;
}

/** @internal */
export type UseSwitchReturn = ReturnType<typeof useSwitch>;

export function useSwitch(props: UseSwitchProps) {
  const {
    root,
    setIsChecked,
    isChecked,
    setIsHovered,
    isHovered,
    setIsActive,
    isActive,
    setIsFocused,
    isFocused,
    setIsFocusVisible,
    isFocusVisible,
  } = useSwitchState(props);

  const isFocusVisibleSupported = useSupports("selector(:focus-visible)");

  const interactionAttrs = {
    "data-hover": dataAttr(isHovered),
    "data-active": dataAttr(isActive),
    "data-focus": dataAttr(isFocused),
    "data-focus-visible": dataAttr(isFocusVisible),
  };

  const stateProps = elementProps({
    ...switchParts.getPart("root", root).props,
    ...interactionAttrs,
  });

  const isControlled = props.checked != null;

  return {
    checked: isChecked,
    setChecked: setIsChecked,
    focused: isFocused,
    setFocused: setIsFocused,
    focusVisible: isFocusVisible,
    setFocusVisible: setIsFocusVisible,

    stateProps,
    rootProps: labelProps({
      ...stateProps,
      onPointerMove() {
        setIsHovered(true);
      },
      onPointerDown() {
        setIsActive(true);
      },
      onPointerUp() {
        setIsActive(false);
      },
      onPointerLeave() {
        setIsHovered(false);
        setIsActive(false);
      },
    }),

    controlProps: elementProps({
      ...switchParts.getPart("control", root).props,
      ...interactionAttrs,
    }),

    thumbProps: elementProps({
      ...switchParts.getPart("thumb", root).props,
      ...interactionAttrs,
    }),

    hiddenInputProps: inputProps({
      ...switchParts.getPart("hiddenInput", root).props,
      checked: isControlled ? isChecked : undefined,
      defaultChecked: !isControlled ? isChecked : undefined,
      // The slot normalizes `invalid` to a boolean, but `invalid={false}` renders `aria-invalid="false"`.
      "aria-invalid": props.invalid,
      ...interactionAttrs,
      onChange(event) {
        setIsChecked(event.currentTarget.checked);

        if (isFocusVisibleSupported) {
          setIsFocusVisible(event.target.matches(":focus-visible"));
        }
      },
      onFocus(event) {
        setIsFocused(true);

        if (isFocusVisibleSupported) {
          setIsFocusVisible(event.target.matches(":focus-visible"));
        }
      },
      onBlur() {
        setIsFocused(false);

        if (isFocusVisibleSupported) {
          setIsFocusVisible(false);
        }
      },
      onKeyDown(event) {
        if (event.key === " ") {
          setIsActive(true);
        }
      },
      onKeyUp(event) {
        if (event.key === " ") {
          setIsActive(false);
        }
      },
    }),
  };
}
