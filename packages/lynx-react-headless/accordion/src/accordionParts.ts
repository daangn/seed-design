import * as React from "@lynx-js/react";
import { accordionPrimitive } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { UseAccordionProps, UseAccordionReturn } from "./useAccordion.js";
import type { UseAccordionContext } from "./useAccordionContext.js";

// Internal module; not exported from the package entry point.

/** @internal */
export const accordionParts = createLynxParts(accordionPrimitive, {});

function getOpenValues(values: string[], multiple: boolean): string[] {
  return accordionPrimitive.definition.slots.root({ values }, { multiple }).values;
}

// Key instance lookup on the stable `toggle` callback instead of attaching the instance to the
// public return object, so spreading `{ ...api, variantProps }` into a Provider still resolves it.
/** @internal */
export function getAccordionInstance(value: Pick<UseAccordionReturn, "toggle">) {
  return accordionParts.getInstance(value.toggle);
}

/**
 * Shared by `useAccordion` and `AccordionRoot`. With `subscribe: false`, uncontrolled open changes
 * do not re-render the root and items subscribe only to their own keyed `item` slot.
 * @internal
 */
export function useAccordionRoot(props: UseAccordionProps, subscribe: boolean): UseAccordionReturn {
  const { values: valuesProp, defaultValues, onValuesChange, disabled, multiple } = props;

  const { instance, api, options, state } = accordionParts.useRoot(
    { values: valuesProp, defaultValues, onValuesChange, disabled, multiple },
    { subscribe },
  );

  const { disabled: isDisabled, multiple: isMultiple } = accordionPrimitive.definition.slots.root(
    state,
    options,
  );

  const rawValues = state.values;
  // Memoize to avoid allocating a new single-mode slice on every render.
  const values = React.useMemo(() => getOpenValues(rawValues, isMultiple), [rawValues, isMultiple]);
  const isOpen = React.useCallback((value: string) => values.includes(value), [values]);

  const toggle = React.useCallback(
    (value: string) => {
      "background only";
      api.toggle(value);
    },
    [api],
  );

  React.useState(() => accordionParts.attachInstance(toggle, instance));

  return React.useMemo(
    () => ({ values, disabled: isDisabled, multiple: isMultiple, isOpen, toggle }),
    [values, isDisabled, isMultiple, isOpen, toggle],
  );
}

/** @internal */
export const AccordionContext = React.createContext<UseAccordionContext | null>(null);

/**
 * Reads the Provider value without subscribing to `values` so sibling items skip re-renders.
 * @internal
 */
export function useAccordionRootContext(): UseAccordionContext {
  const context = React.useContext(AccordionContext);

  if (!context) {
    throw new Error("useAccordionContext must be used within an AccordionRoot");
  }

  return context;
}

/**
 * Subscribes to open values so public `useAccordionContext` returns current `values` and `isOpen`
 * even when `AccordionRoot` runs with `subscribe: false`.
 * @internal
 */
export function useCurrentAccordionContext<Value extends UseAccordionContext | null>(
  value: Value,
): Value {
  const instance = value ? getAccordionInstance(value) : undefined;
  const rawValues = accordionParts.useSelector(instance, (state) => state.values);

  return React.useMemo(() => {
    if (!value || rawValues === undefined) return value;
    const values = getOpenValues(rawValues, value.multiple);
    return { ...value, values, isOpen: (item: string) => values.includes(item) };
  }, [value, rawValues]);
}
