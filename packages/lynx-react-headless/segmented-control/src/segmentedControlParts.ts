import * as React from "@lynx-js/react";
import type { CSSProperties } from "@lynx-js/types";
import { segmentedControlPrimitive } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { ValueStore } from "@seed-design/lynx-react-use-controllable-state";
import type { UseSegmentedControlProps, UseSegmentedControlReturn } from "./useSegmentedControl.js";

// Internal module; not exported from the package entry point.

/** @internal */
export const segmentedControlParts = createLynxParts(segmentedControlPrimitive, {
  item: {
    press: {
      onPress: ({ api, key }) => {
        api.select(key);
      },
      order: "primitive-first",
    },
  },
});

// Key instance lookup on the stable `setValue` callback instead of attaching the instance to the
// public return object, so spreading the result into a new Provider value still resolves it.
/** @internal */
export function getSegmentedControlInstance(value: Pick<UseSegmentedControlReturn, "setValue">) {
  return segmentedControlParts.getInstance(value.setValue);
}

function geometryStyle(segmentCount: number, segmentIndex: number) {
  return {
    "--segment-count": Math.max(segmentCount, 1).toString(),
    "--segment-index": Math.max(segmentIndex, 0).toString(),
  } as CSSProperties;
}

function withValue(
  context: UseSegmentedControlReturn,
  value: string | undefined,
): UseSegmentedControlReturn {
  const segmentIndex = value === undefined ? -1 : context.items.indexOf(value);

  return {
    ...context,
    value,
    segmentIndex,
    rootProps: { ...context.rootProps, style: geometryStyle(context.segmentCount, segmentIndex) },
  };
}

/**
 * Shared by `useSegmentedControl` and `SegmentedControlRoot`. With `subscribe: false`, uncontrolled
 * selection changes do not re-render the root; items subscribe only to their own keyed `item` slot
 * and geometry consumers read the current value through `useCurrentSegmentedControlContext`.
 * @internal
 */
export function useSegmentedControlRoot(
  props: UseSegmentedControlProps,
  subscribe: boolean,
): UseSegmentedControlReturn {
  const {
    value: valueProp,
    defaultValue,
    onValueChange,
    disabled: disabledProp,
    "accessibility-element": accessibilityElement = true,
    "accessibility-role-description": accessibilityRoleDescription = "radiogroup",
  } = props;

  const { instance, api, options, state } = segmentedControlParts.useRoot(
    { value: valueProp, defaultValue, onValueChange, disabled: disabledProp },
    { subscribe },
  );

  const { value, disabled } = segmentedControlPrimitive.definition.slots.root(state, options);

  const setValue = React.useCallback(
    (next: string) => {
      "background only";
      api.setValue(next);
    },
    [api],
  );

  React.useState(() => segmentedControlParts.attachInstance(setValue, instance));

  const [valueStore] = React.useState<ValueStore<string | undefined>>(() => ({
    getSnapshot: () => instance.get().value,
    subscribe: instance.subscribe,
  }));

  const [items, setItems] = React.useState<readonly string[]>([]);

  const registerItem = React.useCallback((itemValue: string) => {
    "background only";
    setItems((current) => (current.includes(itemValue) ? current : [...current, itemValue]));

    return () => {
      "background only";
      setItems((current) => current.filter((item) => item !== itemValue));
    };
  }, []);

  return React.useMemo<UseSegmentedControlReturn>(
    () =>
      withValue(
        {
          value,
          valueStore,
          setValue,
          disabled,
          items,
          segmentCount: items.length,
          segmentIndex: -1,
          registerItem,
          rootProps: {
            "accessibility-element": accessibilityElement,
            "accessibility-role-description": accessibilityRoleDescription,
            style: {},
          },
        },
        value,
      ),
    [
      value,
      valueStore,
      setValue,
      disabled,
      items,
      registerItem,
      accessibilityElement,
      accessibilityRoleDescription,
    ],
  );
}

/**
 * Subscribes to the selected value so the public `useSegmentedControlContext` and the Root view
 * get the current `value`, `segmentIndex`, and geometry style even when `SegmentedControlRoot`
 * runs with `subscribe: false`. Values not created by `useSegmentedControl` are returned as is.
 * @internal
 */
export function useCurrentSegmentedControlContext<Value extends UseSegmentedControlReturn | null>(
  value: Value,
): Value {
  const instance = value ? getSegmentedControlInstance(value) : undefined;
  const current = segmentedControlParts.useSelector(instance, (state) => state.value);

  return React.useMemo(() => {
    if (!value || !instance || current === value.value) return value;
    return withValue(value, current) as Value;
  }, [value, instance, current]);
}
