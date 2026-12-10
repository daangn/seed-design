import * as React from "@lynx-js/react";
import { useCollapsible, type UseCollapsibleReturn } from "@seed-design/lynx-react-collapsible";
import { accordionParts, getAccordionInstance, useAccordionRootContext } from "./accordionParts.js";

export interface UseAccordionItemProps {
  value: string;
  disabled?: boolean;
}

/**
 * Collapsible state for an Accordion item. Can be passed directly to `CollapsibleProvider`
 * so `useCollapsibleTrigger` and `useCollapsibleContent` stay bound to the Accordion state.
 */
export interface UseAccordionItemReturn extends UseCollapsibleReturn {
  value: string;
}

export function useAccordionItem({
  value,
  disabled: itemDisabled = false,
}: UseAccordionItemProps): UseAccordionItemReturn {
  // Read Provider without subscribing to `values` and subscribe only to this item's keyed slot.
  const accordion = useAccordionRootContext();

  const open =
    accordionParts.useSlotState("item", getAccordionInstance(accordion), value)?.open ??
    accordion.isOpen(value);

  const handleOpenChange = React.useCallback(() => {
    "background only";
    accordion.toggle(value);
  }, [accordion, value]);

  const collapsible = useCollapsible({
    open,
    onOpenChange: handleOpenChange,
    disabled: accordion.disabled || itemDisabled,
  });

  return React.useMemo(() => ({ ...collapsible, value }), [collapsible, value]);
}
