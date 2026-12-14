import * as React from "@lynx-js/react";
import { useTabsContentState } from "./useTabsContext.js";
import { useTabsCarouselCameraContext } from "./TabsCarouselCameraContext.js";
import { subscribeNothing, tabsParts } from "./tabsParts.js";
export interface UseTabsContentProps {
  value: string;
}
export function useTabsContent({ value: contentValue }: UseTabsContentProps) {
  const { valueStore, items, registerContent } = useTabsContentState();
  const inCarousel = useTabsCarouselCameraContext();
  const instance = tabsParts.getInstance(valueStore);
  const slot = tabsParts.useSlotState("content", instance, contentValue);
  const storeSelected = React.useSyncExternalStore(
    instance ? subscribeNothing : valueStore.subscribe,
    () => valueStore.getSnapshot() === contentValue,
  );
  const selected = slot ? slot.selected : storeSelected;
  const disabled = items.find((item) => item.value === contentValue)?.disabled ?? false;
  React.useEffect(() => {
    "background only";
    if (inCarousel) return registerContent(contentValue);
  }, [inCarousel, registerContent, contentValue]);

  return React.useMemo(
    () => ({
      isSelected: selected,
      isDisabled: disabled,
      inCarousel,
      contentProps: {
        "accessibility-elements-hidden": !selected,
        "accessibility-role-description": "tabpanel",
        "accessibility-value": selected ? "selected" : "not selected",
      },
    }),
    [selected, disabled, inCarousel],
  );
}
export type UseTabsContentReturn = ReturnType<typeof useTabsContent>;
