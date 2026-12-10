import * as React from "@lynx-js/react";
import { radioGroupPrimitive } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { ValueStore } from "@seed-design/lynx-react-use-controllable-state";
import type { UseRadioGroupProps, UseRadioGroupReturn } from "./useRadioGroup.js";

// Internal module; not exported from the package entry point.

/** @internal */
export const radioGroupParts = createLynxParts(radioGroupPrimitive, {
  item: {
    press: {
      onPress: ({ api, key }) => {
        api.select(key);
      },
    },
  },
});

// Key instance lookup on the stable `setValue` callback instead of attaching the instance to the
// public return object, so spreading the result into a new Provider value still resolves it.
/** @internal */
export function getRadioGroupInstance(value: Pick<UseRadioGroupReturn, "setValue">) {
  return radioGroupParts.getInstance(value.setValue);
}

/**
 * Shared by `useRadioGroup` and `RadioGroupRoot`. With `subscribe: false`, uncontrolled selection
 * changes do not re-render the root and items subscribe only to their own keyed `item` slot.
 * @internal
 */
export function useRadioGroupRoot(
  props: UseRadioGroupProps,
  subscribe: boolean,
): UseRadioGroupReturn {
  const {
    value: valueProp,
    defaultValue,
    onValueChange,
    disabled: disabledProp,
    invalid: invalidProp,
    "accessibility-element": accessibilityElement = false,
    "accessibility-role-description": accessibilityRoleDescription = "radiogroup",
    "accessibility-traits": accessibilityTraits,
  } = props;

  const { instance, api, options, state } = radioGroupParts.useRoot(
    {
      value: valueProp,
      defaultValue,
      onValueChange,
      disabled: disabledProp,
      invalid: invalidProp,
    },
    { subscribe },
  );

  const { value, disabled, invalid } = radioGroupPrimitive.definition.slots.root(state, options);

  const setValue = React.useCallback(
    (next: string) => {
      "background only";
      api.setValue(next);
    },
    [api],
  );

  React.useState(() => radioGroupParts.attachInstance(setValue, instance));

  const [valueStore] = React.useState<ValueStore<string | undefined>>(() => ({
    getSnapshot: () => instance.get().value,
    subscribe: instance.subscribe,
  }));

  const resolvedAccessibilityTraits = accessibilityTraits ?? (disabled ? "disabled" : undefined);

  return React.useMemo<UseRadioGroupReturn>(
    () => ({
      value,
      valueStore,
      setValue,
      disabled,
      invalid,
      rootProps: {
        "accessibility-element": accessibilityElement,
        "accessibility-role-description": accessibilityRoleDescription,
        "accessibility-traits": resolvedAccessibilityTraits,
      },
    }),
    [
      value,
      valueStore,
      setValue,
      disabled,
      invalid,
      accessibilityElement,
      accessibilityRoleDescription,
      resolvedAccessibilityTraits,
    ],
  );
}

/**
 * Subscribes to the selected value so public `useRadioGroupContext` returns the current `value`
 * even when `RadioGroupRoot` runs with `subscribe: false`. Values not created by `useRadioGroup`
 * are returned as is.
 * @internal
 */
export function useCurrentRadioGroupContext<Value extends UseRadioGroupReturn | null>(
  value: Value,
): Value {
  const instance = value ? getRadioGroupInstance(value) : undefined;
  const current = radioGroupParts.useSelector(instance, (state) => state.value);

  return React.useMemo(() => {
    if (!value || !instance || current === value.value) return value;
    return { ...value, value: current };
  }, [value, instance, current]);
}
