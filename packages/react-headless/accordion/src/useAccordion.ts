import { dataAttr, elementProps } from "@seed-design/dom-utils";
import { accordionPrimitive } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { useCallback, useId, useMemo } from "react";
import * as dom from "./dom";

const accordionParts = /*#__PURE__*/ (() =>
  createReactParts(accordionPrimitive, {
    root: {
      attrs: ({ disabled }) => ({ "data-disabled": dataAttr(disabled) }),
    },
  }))();

export interface UseAccordionProps {
  values?: string[];
  defaultValues?: string[];
  onValuesChange?: (values: string[]) => void;
  disabled?: boolean;
  multiple?: boolean;
}

export type UseAccordionReturn = ReturnType<typeof useAccordion>;

export function useAccordion(props: UseAccordionProps) {
  const accordionId = useId();
  const isMultiple = props.multiple === true;
  const disabled = props.disabled ?? false;
  const rootId = dom.getRootId(accordionId);

  const root = accordionParts.useRoot({
    values: props.values,
    defaultValues: props.defaultValues,
    onValuesChange: props.onValuesChange,
    disabled,
    multiple: isMultiple,
  });

  const { api, state } = root;

  // The root slot reads no options besides `disabled` and `multiple`, so the part stays stable
  // across renders that only pass a new `onValuesChange`.
  const rootPart = useMemo(
    () =>
      accordionParts.getPart("root", { api, state, options: { disabled, multiple: isMultiple } }),
    [api, state, disabled, isMultiple],
  );

  const { values } = rootPart.state;

  const isOpen = useCallback((itemValue: string) => values.includes(itemValue), [values]);

  const getEnabledValues = useCallback(() => {
    return dom.getEnabledValues(rootId);
  }, [rootId]);

  const focusTriggerByValue = useCallback(
    (value: string) => {
      dom.getTriggerByValue(rootId, value)?.focus();
    },
    [rootId],
  );

  const focusPrev = useCallback(
    (value: string) => {
      const enabledValues = getEnabledValues();
      const currentIndex = enabledValues.indexOf(value);
      if (currentIndex === -1) return;

      const prevValue =
        enabledValues[currentIndex - 1 < 0 ? enabledValues.length - 1 : currentIndex - 1];

      if (!prevValue) return;

      focusTriggerByValue(prevValue);
    },
    [focusTriggerByValue, getEnabledValues],
  );

  const focusNext = useCallback(
    (value: string) => {
      const enabledValues = getEnabledValues();
      const currentIndex = enabledValues.indexOf(value);
      if (currentIndex === -1) return;

      const nextValue =
        enabledValues[currentIndex + 1 >= enabledValues.length ? 0 : currentIndex + 1];

      if (!nextValue) return;

      focusTriggerByValue(nextValue);
    },
    [focusTriggerByValue, getEnabledValues],
  );

  const focusFirst = useCallback(() => {
    const firstValue = getEnabledValues()[0];
    if (!firstValue) return;

    focusTriggerByValue(firstValue);
  }, [focusTriggerByValue, getEnabledValues]);

  const focusLast = useCallback(() => {
    const enabledValues = getEnabledValues();
    const lastValue = enabledValues[enabledValues.length - 1];
    if (!lastValue) return;

    focusTriggerByValue(lastValue);
  }, [focusTriggerByValue, getEnabledValues]);

  const toggle = useCallback(
    (itemValue: string) => {
      api.toggle(itemValue);
    },
    [api],
  );

  return useMemo(
    () => ({
      accordionId,
      rootId,
      disabled,
      values,
      isOpen,
      toggle,
      focusPrev,
      focusNext,
      focusFirst,
      focusLast,
      rootProps: elementProps({
        id: rootId,
        "data-accordion-root": rootId,
        ...rootPart.props,
      }),
    }),
    [
      accordionId,
      disabled,
      focusFirst,
      focusLast,
      focusNext,
      focusPrev,
      isOpen,
      rootId,
      rootPart.props,
      toggle,
      values,
    ],
  );
}
