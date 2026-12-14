import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";

import {
  dataAttr,
  elementProps,
  inputProps,
  labelProps,
  visuallyHidden,
} from "@seed-design/dom-utils";
import { useSupports } from "@seed-design/react-supports";
import { checkboxPrimitive, type CheckboxSlotState } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";

type SetStateFn<T> = Dispatch<SetStateAction<T>>;

const stateAttrs = (state: CheckboxSlotState) => ({
  "data-checked": dataAttr(state.checked),
  "data-indeterminate": dataAttr(state.indeterminate),
  "data-disabled": dataAttr(state.disabled),
  "data-invalid": dataAttr(state.invalid),
  "data-required": dataAttr(state.required),
});

const checkboxParts = /*#__PURE__*/ (() =>
  createReactParts(checkboxPrimitive, {
    root: { attrs: stateAttrs },
    control: { attrs: (state) => ({ ...stateAttrs(state), "aria-hidden": true }) },
    hiddenInput: {
      slot: "control",
      attrs: (state) => ({
        type: "checkbox",
        role: "checkbox",
        disabled: state.disabled,
        required: state.required,
        style: visuallyHidden,
        ...stateAttrs(state),
      }),
    },
  }))();

interface UseCheckboxStateProps {
  checked?: boolean;

  defaultChecked?: boolean;

  onCheckedChange?: (checked: boolean) => void;

  indeterminate?: boolean;
}

function useCheckboxState(props: UseCheckboxProps) {
  const root = checkboxParts.useRoot({
    checked: props.checked,
    defaultChecked: props.defaultChecked,
    onCheckedChange: props.onCheckedChange,
    indeterminate: props.indeterminate,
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

  const inputRef = useRef<HTMLInputElement>(null);
  const initialCheckedRef = useRef(isChecked);

  useEffect(() => {
    const form = inputRef.current?.form;

    if (form) {
      const reset = () => setIsChecked(initialCheckedRef.current);
      form.addEventListener("reset", reset);
      return () => form.removeEventListener("reset", reset);
    }
  }, [setIsChecked]);

  useEffect(() => {
    if (!inputRef.current) return;
    inputRef.current.indeterminate = props.indeterminate ?? false;
  }, [props.indeterminate]);

  return {
    root,
    refs: { input: inputRef },
    isIndeterminate: props.indeterminate ?? false,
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

export interface UseCheckboxProps extends UseCheckboxStateProps {
  disabled?: boolean;

  invalid?: boolean;

  required?: boolean;
}

/** @internal */
export type UseCheckboxReturn = ReturnType<typeof useCheckbox>;

export function useCheckbox(props: UseCheckboxProps) {
  const {
    root,
    refs,
    isIndeterminate,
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
  } = useCheckboxState(props);

  const isFocusVisibleSupported = useSupports("selector(:focus-visible)");

  const interactionAttrs = {
    "data-hover": dataAttr(isHovered),
    "data-active": dataAttr(isActive),
    "data-focus": dataAttr(isFocused),
    "data-focus-visible": dataAttr(isFocusVisible),
  };

  const stateProps = elementProps({
    ...checkboxParts.getPart("root", root).props,
    ...interactionAttrs,
  });

  const isControlled = props.checked != null;

  return {
    indeterminate: isIndeterminate,
    checked: isChecked,
    setChecked: setIsChecked,
    focused: isFocused,
    setFocused: setIsFocused,
    focusVisible: isFocusVisible,
    setFocusVisible: setIsFocusVisible,

    refs,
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
      ...checkboxParts.getPart("control", root).props,
      ...interactionAttrs,
    }),

    hiddenInputProps: inputProps({
      ...checkboxParts.getPart("hiddenInput", root).props,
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
