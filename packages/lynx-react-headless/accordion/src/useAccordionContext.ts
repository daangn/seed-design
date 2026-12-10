import { useContext, type Provider } from "@lynx-js/react";
import { AccordionContext, useCurrentAccordionContext } from "./accordionParts.js";
import type { UseAccordionReturn } from "./useAccordion.js";

export interface UseAccordionContext extends UseAccordionReturn {}

export const AccordionProvider: Provider<UseAccordionContext | null> = AccordionContext.Provider;

/**
 * Reads the `useAccordion` result provided by `AccordionRoot`.
 * Returns `null` outside a Provider when `strict` is `false`.
 */
export function useAccordionContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseAccordionContext | null : UseAccordionContext {
  const context = useContext(AccordionContext);

  if (!context && strict) {
    throw new Error("useAccordionContext must be used within an AccordionRoot");
  }

  return useCurrentAccordionContext(context) as UseAccordionContext;
}
