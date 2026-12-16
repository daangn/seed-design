import { useCallback, useId, useMemo, useState } from "react";

import { dataAttr, elementProps, inputProps, visuallyHidden } from "@seed-design/dom-utils";
import { segmentedControlPrimitive } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { useSupports } from "@seed-design/react-supports";
import * as dom from "./dom";
import { useIsSSR } from "./useIsSSR";

type SetStateFn<T> = React.Dispatch<React.SetStateAction<T>>;

const segmentedControlParts = /*#__PURE__*/ (() =>
  createReactParts(segmentedControlPrimitive, {
    root: {
      attrs: () => ({ role: "radiogroup" }),
    },
    item: {
      attrs: ({ checked }) => ({ "data-checked": dataAttr(checked) }),
    },
    hiddenInput: {
      slot: "item",
      attrs: (_, { key }) => ({ type: "radio", value: key, style: visuallyHidden }),
    },
  }))();

interface UseSegmentedControlStateProps {
  value?: string;

  defaultValue?: string;

  onValueChange?: (value: string) => void;
}

function useSegmentedControlState(props: UseSegmentedControlStateProps & { disabled?: boolean }) {
  const root = segmentedControlParts.useRoot({
    value: props.value,
    defaultValue: props.defaultValue,
    onValueChange: props.onValueChange,
    disabled: props.disabled,
  });

  const { api, instance } = root;

  const { value } = root.state;

  const setValue = useCallback<SetStateFn<string | undefined>>(
    (next) => {
      api.setValue(typeof next === "function" ? next(instance.get().value) : next);
    },
    [api, instance],
  );

  const [hoveredValue, setHoveredValue] = useState<string | null>(null);
  const [activeValue, setActiveValue] = useState<string | null>(null);
  const [focusedValue, setFocusedValue] = useState<string | null>(null);
  const [isFocusVisible, setIsFocusVisible] = useState(false);

  const [rootEl, setRootEl] = useState<HTMLElement | null>(null);

  const segmentCount = useMemo(() => {
    return rootEl ? dom.getAllValues(rootEl).length : 0;
  }, [rootEl]);

  const segmentIndex = useMemo(() => {
    return value && rootEl ? dom.getSegmentIndex(value, rootEl) : -1;
  }, [value, rootEl]);

  return {
    root,
    refs: {
      root: setRootEl,
    },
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

    segmentCount,
    segmentIndex,
  };
}

export interface UseSegmentedControlProps extends UseSegmentedControlStateProps {
  disabled?: boolean;

  name?: string;

  form?: string;
}

export interface UseSegmentedControlItemProps {
  value: string;

  disabled?: boolean;

  invalid?: boolean;
}

/** @internal */
export type UseSegmentedControlReturn = ReturnType<typeof useSegmentedControl>;

/** @internal */
export type GetItemPropsReturn = ReturnType<UseSegmentedControlReturn["getItemProps"]>;

export function useSegmentedControl(props: UseSegmentedControlProps) {
  const id = useId();

  const {
    root,
    refs,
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
    segmentCount,
    segmentIndex,
  } = useSegmentedControlState(props);

  const { disabled, form, name } = props;

  const isControlled = props.value !== undefined;
  const isFocusVisibleSupported = useSupports("selector(:focus-visible)");
  const isSSR = useIsSSR();

  const rootPart = segmentedControlParts.getPart("root", root);

  const stateProps = elementProps({
    "data-disabled": dataAttr(rootPart.state.disabled),
    "data-ssr": dataAttr(isSSR),
  });

  return {
    value,
    setValue,

    refs,
    stateProps,

    rootProps: elementProps({
      ...rootPart.props,
      ...stateProps,
      style: {
        "--segment-index": segmentIndex.toString(),
        "--segment-count": segmentCount.toString(),
      } as React.CSSProperties,
    }),

    getItemProps(itemProps: UseSegmentedControlItemProps) {
      const { value: itemValue, disabled: itemDisabled, invalid: itemInvalid } = itemProps;
      const partOptions = { key: itemValue };
      const itemPart = segmentedControlParts.getPart("item", root, partOptions);

      const itemState = {
        invalid: !!itemInvalid,
        disabled: !!itemDisabled || disabled,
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
        "data-invalid": dataAttr(itemState.invalid),
        "data-value": itemValue,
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

        hiddenInputProps: inputProps({
          name: name || id,
          form,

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
          ...(isControlled && { checked: itemState.checked }),
          ...(!isControlled && { defaultChecked: itemState.checked }),
          ...segmentedControlParts.getPart("hiddenInput", root, partOptions).props,
        }),
      };
    },
  };
}
