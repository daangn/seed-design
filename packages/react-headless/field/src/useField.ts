import { ariaAttr, dataAttr, elementProps, inputProps, labelProps } from "@seed-design/dom-utils";
import { fieldPrimitive, type FieldSlotState } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { useCallback, useId, useState, type Dispatch, type SetStateAction } from "react";
import { getDescriptionId, getErrorMessageId, getInputId, getLabelId } from "./dom";
import { useSupports } from "@seed-design/react-supports";

const fieldParts = /*#__PURE__*/ (() =>
  createReactParts(fieldPrimitive, {
    root: {
      attrs: (state: FieldSlotState) => ({
        "data-focus": dataAttr(state.focused),
        "data-readonly": dataAttr(state.readOnly),
        "data-disabled": dataAttr(state.disabled),
        "data-invalid": dataAttr(state.invalid),
      }),
    },
  }))();

function useFieldState(props: UseFieldProps) {
  const root = fieldParts.useRoot({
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

  const [isLabelRendered, setIsLabelRendered] = useState(false);

  const labelRef = useCallback((node: HTMLLabelElement | null) => {
    setIsLabelRendered(!!node);
  }, []);

  const [isDescriptionRendered, setIsDescriptionRendered] = useState(false);

  const descriptionRef = useCallback((node: HTMLElement | null) => {
    setIsDescriptionRendered(!!node);
  }, []);

  const [isErrorMessageRendered, setIsErrorMessageRendered] = useState(false);

  const errorMessageRef = useCallback((node: HTMLElement | null) => {
    setIsErrorMessageRendered(!!node);
  }, []);

  return {
    root,
    refs: {
      label: labelRef,
      description: descriptionRef,
      errorMessage: errorMessageRef,
    },

    isHovered,
    isActive,
    isFocusVisible,
    renderedElements: {
      label: isLabelRendered,
      description: isDescriptionRendered,
      errorMessage: isErrorMessageRendered,
    },

    setIsHovered,
    setIsActive,
    setIsFocused,
    setIsFocusVisible,
  };
}

export interface UseFieldProps {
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

/** @internal */
export type UseFieldReturn = ReturnType<typeof useField>;

export function useField(props: UseFieldProps) {
  const id = useId();

  const isFocusVisibleSupported = useSupports("selector(:focus-visible)");

  const {
    root,
    refs,
    renderedElements,
    isHovered,
    isActive,
    isFocusVisible,
    setIsHovered,
    setIsActive,
    setIsFocused,
    setIsFocusVisible,
  } = useFieldState(props);

  const fieldPart = fieldParts.getPart("root", root);
  const { disabled, readOnly, invalid, required, focused: isFocused } = fieldPart.state;

  const ariaDescribedBy =
    [
      renderedElements.description ? getDescriptionId(id) : false,
      renderedElements.errorMessage ? getErrorMessageId(id) : false,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  const stateProps = elementProps({
    "data-hover": dataAttr(isHovered),
    "data-active": dataAttr(isActive),
    "data-focus-visible": dataAttr(isFocusVisible),
    ...fieldPart.props,
  });

  return {
    refs,

    active: isActive,
    focused: isFocused,
    invalid,
    required,

    setIsFocused,
    setIsFocusVisible,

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

    labelProps: labelProps({
      ...stateProps,
      id: getLabelId(id),
      htmlFor: getInputId(id),
    }),

    inputProps: inputProps({
      disabled,
      readOnly,
      name: props.name || id,
      id: getInputId(id),
    }),

    inputAriaAttributes: elementProps({
      ...(renderedElements.label && { "aria-labelledby": getLabelId(id) }),
      "aria-describedby": ariaDescribedBy,
      "aria-required": ariaAttr(required),
      "aria-invalid": ariaAttr(invalid),
      "aria-readonly": ariaAttr(readOnly),
      "aria-disabled": ariaAttr(disabled),
    }),
    inputHandlers: inputProps({
      onChange: (event) => {
        if (isFocusVisibleSupported) {
          setIsFocusVisible(event.target.matches(":focus-visible"));
        }
      },
      onBlur(event) {
        // Controls spread these on a container; focus moving between its parts stays focused.
        if (event.currentTarget.contains(event.relatedTarget)) return;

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
    }),

    descriptionProps: elementProps({
      ...stateProps,
      id: getDescriptionId(id),
    }),

    errorMessageProps: elementProps({
      ...stateProps,
      id: getErrorMessageId(id),
      "aria-live": "polite",
    }),
  };
}
