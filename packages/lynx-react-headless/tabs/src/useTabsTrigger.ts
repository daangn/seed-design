import * as React from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { usePressTap } from "@seed-design/lynx-react-use-press-tap";
import { useTabsTriggerState } from "./useTabsContext.js";
import { getTabsLayoutWidth } from "./Tabs.utils.js";
import { subscribeNothing, tabsParts } from "./tabsParts.js";
type NativeViewProps = IntrinsicElements["view"];
type LayoutChangeHandler = NonNullable<NativeViewProps["bindlayoutchange"]>;

export interface UseTabsTriggerProps extends Pick<
  NativeViewProps,
  | "children"
  | "bindtap"
  | "main-thread:bindtap"
  | "main-thread:bindtouchstart"
  | "main-thread:bindtouchend"
  | "main-thread:bindtouchcancel"
  | "accessibility-label"
> {
  value: string;
  disabled?: boolean;
}
export function useTabsTrigger({
  value: triggerValue,
  disabled = false,
  children,
  bindtap,
  "accessibility-label": accessibilityLabel,
  "main-thread:bindtap": mainThreadBindtap,
  "main-thread:bindtouchstart": mainThreadBindtouchstart,
  "main-thread:bindtouchend": mainThreadBindtouchend,
  "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
}: UseTabsTriggerProps) {
  const {
    valueStore,
    visualValueStore,
    registerTrigger,
    updateTriggerDisabled,
    updateTriggerWidth,
    selectValue,
  } = useTabsTriggerState();
  const instance = tabsParts.getInstance(valueStore);
  const slot = tabsParts.useSlotState("trigger", instance, triggerValue);
  const storeSelected = React.useSyncExternalStore(
    instance ? subscribeNothing : valueStore.subscribe,
    () => valueStore.getSnapshot() === triggerValue,
  );
  const selected = slot ? slot.selected : storeSelected;
  const visuallySelected = React.useSyncExternalStore(
    visualValueStore.subscribe,
    () => visualValueStore.getSnapshot() === triggerValue,
  );

  React.useEffect(() => {
    "background only";
    return registerTrigger(triggerValue, disabled);
  }, [registerTrigger, triggerValue]);

  React.useEffect(() => {
    "background only";
    updateTriggerDisabled(triggerValue, disabled);
  }, [updateTriggerDisabled, triggerValue, disabled]);

  const handleTap = React.useCallback<NonNullable<NativeViewProps["bindtap"]>>(
    (...args) => {
      "background only";
      bindtap?.(...args);
      selectValue(triggerValue);
    },
    [bindtap, selectValue, triggerValue],
  );
  const { pressed, bindtouchstart, bindtouchend, bindtouchcancel, ...pressHandlers } = usePressTap({
    disabled,
    onTap: handleTap,
    mainThreadOnTap: mainThreadBindtap,
    mainThreadOnTouchStart: mainThreadBindtouchstart,
    mainThreadOnTouchEnd: mainThreadBindtouchend,
    mainThreadOnTouchCancel: mainThreadBindtouchcancel,
  });
  const handleLayoutChange = React.useCallback<LayoutChangeHandler>(
    (...args) => {
      "background only";
      const width = getTabsLayoutWidth(args[0]);
      if (width !== null) updateTriggerWidth(triggerValue, width);
    },
    [updateTriggerWidth, triggerValue],
  );
  const label =
    typeof children === "string" || typeof children === "number" ? String(children) : undefined;

  return React.useMemo(
    () => ({
      isSelected: selected,
      isVisuallySelected: visuallySelected,
      isDisabled: disabled,
      isPressed: pressed,
      triggerProps: {
        ...pressHandlers,
        bindlayoutchange: handleLayoutChange,
        "accessibility-element": true,
        "accessibility-role-description": "tab",
        "accessibility-label": accessibilityLabel ?? label,
        "accessibility-value": selected ? "selected" : "not selected",
        "accessibility-traits": disabled
          ? ("disabled" as const)
          : selected
            ? ("selected" as const)
            : ("button" as const),
      },
      bindtouchstart,
      bindtouchend,
      bindtouchcancel,
    }),
    [
      selected,
      visuallySelected,
      disabled,
      pressed,
      handleLayoutChange,
      accessibilityLabel,
      label,
      pressHandlers.bindtap,
      pressHandlers["main-thread:bindtap"],
      pressHandlers["main-thread:bindtouchstart"],
      pressHandlers["main-thread:bindtouchend"],
      pressHandlers["main-thread:bindtouchcancel"],
      bindtouchstart,
      bindtouchend,
      bindtouchcancel,
    ],
  );
}
export type UseTabsTriggerReturn = ReturnType<typeof useTabsTrigger>;
