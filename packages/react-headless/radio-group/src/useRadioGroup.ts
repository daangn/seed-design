import { useCallback, useState, type Dispatch, type SetStateAction } from "react";

import {
  ariaAttr,
  dataAttr,
  elementProps,
  inputProps,
  visuallyHidden,
} from "@seed-design/dom-utils";
import { useFieldset } from "@seed-design/react-fieldset";
import { radioGroupPrimitive, type RadioGroupRootSlotState } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { useSupports } from "@seed-design/react-supports";

type SetStateFn<T> = Dispatch<SetStateAction<T>>;

const rootStateAttrs = ({ disabled, invalid }: RadioGroupRootSlotState) => ({
  "data-disabled": dataAttr(disabled),
  "data-invalid": dataAttr(invalid),
});

const radioGroupParts = /*#__PURE__*/ (() =>
  createReactParts(radioGroupPrimitive, {
    root: {
      attrs: (state) => ({
        ...rootStateAttrs(state),

        // fieldset.rootProps gives role="group"
        // see: https://w3c.github.io/aria/#radiogroup
        role: "radiogroup",

        "aria-invalid": ariaAttr(state.invalid),
        "aria-disabled": ariaAttr(state.disabled),
      }),
    },
    item: {
      attrs: ({ checked }) => ({ "data-checked": dataAttr(checked) }),
    },
    control: {
      slot: "item",
      attrs: () => ({ "aria-hidden": true }),
    },
    hiddenInput: {
      slot: "item",
      attrs: (_, { key }) => ({ type: "radio", value: key, style: visuallyHidden }),
    },
  }))();

interface UseRadioGroupStateProps {
  value?: string;

  defaultValue?: string;

  onValueChange?: (value: string) => void;
}

function useRadioGroupState(
  props: UseRadioGroupStateProps & { disabled?: boolean; invalid?: boolean },
) {
  const root = radioGroupParts.useRoot({
    value: props.value,
    defaultValue: props.defaultValue,
    onValueChange: props.onValueChange,
    disabled: props.disabled,
    invalid: props.invalid,
  });

  const { api, instance } = root;

  // The public type stays `string` even before any value is selected.
  const value = root.state.value as string;

  const setValue = useCallback<SetStateFn<string>>(
    (next) => {
      api.setValue(typeof next === "function" ? next(instance.get().value as string) : next);
    },
    [api, instance],
  );

  const [hoveredValue, setHoveredValue] = useState<string | null>(null);
  const [activeValue, setActiveValue] = useState<string | null>(null);
  const [focusedValue, setFocusedValue] = useState<string | null>(null);
  const [isFocusVisible, setIsFocusVisible] = useState(false);

  return {
    root,
    value,
    setValue,
    hoveredValue,
    setHoveredValue,
    activeValue,
    setActiveValue,
    focusedValue,
    setFocusedValue,
    isFocusVisible,
    setIsFocusVisible,
  };
}

export interface UseRadioGroupProps extends UseRadioGroupStateProps {
  /**
   * @default false
   */
  disabled?: boolean;

  /**
   * @default false
   */
  invalid?: boolean;

  // not implementing `required` behavior yet; currently we require users to have value or defaultValue
  // as well as `readOnly`

  name?: string;

  form?: string;
}

export interface RadioItemProps {
  value: string;

  disabled?: boolean;

  // note: individual radio item shouldn't be invalid independently
}

/** @internal */
export type UseRadioGroupReturn = ReturnType<typeof useRadioGroup>;

/** @internal */
export type GetItemPropsReturn = ReturnType<UseRadioGroupReturn["getItemProps"]>;

export function useRadioGroup(props: UseRadioGroupProps) {
  const { disabled = false, invalid = false, form, name } = props;

  const fieldset = useFieldset();

  const {
    root,
    value,
    setValue,
    hoveredValue,
    setHoveredValue,
    activeValue,
    setActiveValue,
    focusedValue,
    setFocusedValue,
    isFocusVisible,
    setIsFocusVisible,
  } = useRadioGroupState({ ...props, disabled, invalid });

  const rootPart = radioGroupParts.getPart("root", root);
  const stateProps = elementProps(rootStateAttrs(rootPart.state));

  const isControlled = props.value !== undefined;
  const isFocusVisibleSupported = useSupports("selector(:focus-visible)");

  return {
    value,
    setValue,

    refs: fieldset.refs,

    invalid,

    stateProps,

    rootProps: elementProps({
      ...fieldset.rootProps,
      ...rootPart.props,
    }),

    labelProps: elementProps({
      ...fieldset.labelProps,
      ...stateProps,
    }),

    descriptionProps: elementProps({
      ...fieldset.descriptionProps,
      ...stateProps,
    }),

    errorMessageProps: elementProps({
      ...fieldset.errorMessageProps,
      ...stateProps,
    }),

    getItemProps(itemProps: RadioItemProps) {
      const { value: itemValue, disabled: itemDisabled } = itemProps;
      const partOptions = { key: itemValue };
      const itemPart = radioGroupParts.getPart("item", root, partOptions);

      const itemState = {
        disabled: !!itemDisabled || rootPart.state.disabled,
        checked: itemPart.state.checked,
        focused: focusedValue === itemValue,
        hovered: hoveredValue === itemValue,
        active: activeValue === itemValue,
      };

      const itemStateProps = elementProps({
        "data-focus": dataAttr(itemState.focused),
        "data-focus-visible": dataAttr(itemState.focused && isFocusVisible),
        "data-disabled": dataAttr(itemState.disabled),
        ...itemPart.props,
        "data-active": dataAttr(itemState.active),
        "data-hover": dataAttr(itemState.hovered),
      });

      return {
        ...itemState,

        setFocusedValue,
        setIsFocusVisible,

        stateProps: itemStateProps,

        rootProps: elementProps({
          ...itemStateProps,
          onPointerMove() {
            if (itemState.disabled) return;
            setHoveredValue(itemProps.value);
          },
          onPointerLeave() {
            if (itemState.disabled) return;
            setHoveredValue(null);
            setActiveValue(null);
          },
          onPointerDown(event) {
            if (itemState.disabled) return;

            // On pointerdown, the input blurs and returns focus to the `body`,
            // we need to prevent this.
            if (itemState.focused && event.pointerType === "mouse") {
              event.preventDefault();
            }

            setActiveValue(itemProps.value);
          },
          onPointerUp() {
            if (itemState.disabled) return;
            setActiveValue(null);
          },
        }),

        controlProps: elementProps({
          ...radioGroupParts.getPart("control", root, partOptions).props,
          ...itemStateProps,
        }),

        hiddenInputProps: inputProps({
          name: name || fieldset.id,
          form: form,
          onChange(event) {
            if (itemDisabled) return;

            if (event.target.checked) {
              root.api.select(itemProps.value);
            }

            if (isFocusVisibleSupported) {
              setIsFocusVisible(event.target.matches(":focus-visible"));
            }
          },
          onBlur() {
            setFocusedValue(null);

            if (isFocusVisibleSupported) {
              setIsFocusVisible(false);
            }
          },
          onFocus(event) {
            setFocusedValue(itemProps.value);

            if (isFocusVisibleSupported) {
              setIsFocusVisible(event.target.matches(":focus-visible"));
            }
          },
          onKeyDown(event) {
            if (event.key === " ") {
              setActiveValue(itemProps.value);
            }
          },
          onKeyUp(event) {
            if (event.key === " ") {
              setActiveValue(null);
            }
          },
          disabled: itemState.disabled,
          defaultChecked: isControlled ? undefined : itemState.checked,
          checked: isControlled ? itemState.checked : undefined,
          ...radioGroupParts.getPart("hiddenInput", root, partOptions).props,
        }),
      };
    },
  };
}
