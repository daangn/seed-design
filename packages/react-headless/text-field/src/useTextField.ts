import { ariaAttr, buttonProps, dataAttr, elementProps, inputProps } from "@seed-design/dom-utils";
import { textFieldPrimitive, type TextFieldSlotState } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import {
  useCallback,
  useId,
  useRef,
  useState,
  type Dispatch,
  type InputHTMLAttributes,
  type SetStateAction,
  type TextareaHTMLAttributes,
} from "react";
import { useSupports } from "@seed-design/react-supports";

const stateAttrs = (state: TextFieldSlotState) => ({
  "data-focus": dataAttr(state.focused),
  "data-readonly": dataAttr(state.readOnly),
  "data-disabled": dataAttr(state.disabled),
  "data-invalid": dataAttr(state.invalid),
  "data-empty": dataAttr(state.empty),
});

const textFieldParts = /*#__PURE__*/ (() =>
  createReactParts(textFieldPrimitive, {
    root: { attrs: stateAttrs },
    input: {
      attrs: (state) => ({
        ...stateAttrs(state),
        "aria-required": ariaAttr(state.required),
        "aria-invalid": ariaAttr(state.invalid),
        disabled: state.disabled,
        readOnly: state.readOnly,
      }),
    },
    clearButton: {
      attrs: (state) => ({ disabled: state.disabled, hidden: state.disabled }),
    },
  }))();

interface UseTextFieldStateProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

function useTextFieldState(props: UseTextFieldProps) {
  const root = textFieldParts.useRoot({
    value: props.value,
    defaultValue: props.defaultValue,
    onValueChange: props.onValueChange,
    disabled: props.disabled,
    readOnly: props.readOnly,
    invalid: props.invalid,
    required: props.required,
  });

  const { api, instance } = root;

  const setIsFocused = useCallback<Dispatch<SetStateAction<boolean>>>(
    (next) => {
      api.setFocused(typeof next === "function" ? next(instance.get().focused) : next);
    },
    [api, instance],
  );

  const [isHovered, setIsHovered] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [isFocusVisible, setIsFocusVisible] = useState(false);

  return {
    root,
    isHovered,
    isActive,
    isFocusVisible,

    setIsHovered,
    setIsActive,
    setIsFocused,
    setIsFocusVisible,
  };
}

export interface UseTextFieldProps extends UseTextFieldStateProps {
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

  name?: string;
}

export type UseTextFieldReturn = ReturnType<typeof useTextField>;

/**
 * Sets the value through the native setter and dispatches an `input` event, so React's `onChange`
 * runs as if the user typed. This updates both controlled and uncontrolled inputs.
 */
function clearInputValue(input: HTMLInputElement | HTMLTextAreaElement) {
  // Read the setter from the element's own prototype rather than this window's classes, so an
  // element from another document (e.g. portaled into an iframe) gets the setter of its own kind.
  // React tracks the value on the element itself, so the prototype setter bypasses that tracker.
  const prototype = Object.getPrototypeOf(input);
  Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(input, "");
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

export function useTextField(props: UseTextFieldProps) {
  const id = useId();
  const { defaultValue } = props;

  const isFocusVisibleSupported = useSupports("selector(:focus-visible)");

  const {
    root,
    isHovered,
    isActive,
    isFocusVisible,
    setIsHovered,
    setIsActive,
    setIsFocused,
    setIsFocusVisible,
  } = useTextFieldState(props);

  const { api } = root;
  const rootPart = textFieldParts.getPart("root", root);
  const { value: stateValue, focused: isFocused, invalid, required } = rootPart.state;

  // Keeps an uncontrolled DOM input uncontrolled, so a form reset restores `defaultValue`.
  const isUncontrolled = props.value === undefined;

  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  const interactionAttrs = {
    "data-hover": dataAttr(isHovered),
    "data-active": dataAttr(isActive),
    "data-focus-visible": dataAttr(isFocusVisible),
  };

  const stateProps = elementProps({ ...interactionAttrs, ...rootPart.props });

  return {
    value: stateValue,
    active: isActive,
    focused: isFocused,
    invalid,
    required,

    setIsFocused,
    setIsFocusVisible,

    inputRef,

    stateProps,

    rootProps: elementProps({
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

    inputProps: inputProps({
      ...interactionAttrs,
      ...textFieldParts.getPart("input", root).props,
      ...(isUncontrolled && defaultValue && { defaultValue }),
      ...(!isUncontrolled && { value: stateValue }),
      name: props.name || id,

      onChange: (event) => {
        api.setValue(event.target.value);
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
      onFocus(event) {
        setIsFocused(true);
        if (isFocusVisibleSupported) {
          setIsFocusVisible(event.target.matches(":focus-visible"));
        }
      },
    }) as InputHTMLAttributes<HTMLInputElement> | TextareaHTMLAttributes<HTMLTextAreaElement>,

    clearButtonProps: buttonProps({
      type: "button",
      ...textFieldParts.getPart("clearButton", root).props,

      // Keep the focus where it is: a focused input stays focused, and an unfocused one stays unfocused.
      onMouseDown(event) {
        event.preventDefault();
      },
      onClick(event) {
        const input = inputRef.current;
        if (!input) return;

        // Activated with the keyboard: the button is about to unmount, so hand the focus to the input.
        const shouldFocusInput =
          event.currentTarget === event.currentTarget.ownerDocument.activeElement;

        clearInputValue(input);

        if (shouldFocusInput) {
          input.focus();
        }
      },
    }),
  };
}
