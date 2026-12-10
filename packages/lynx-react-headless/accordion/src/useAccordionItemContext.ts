import { createContext, useContext, type Provider } from "@lynx-js/react";
import type { UseAccordionItemReturn } from "./useAccordionItem.js";

export interface UseAccordionItemContext extends UseAccordionItemReturn {}

const AccordionItemContext = createContext<UseAccordionItemContext | null>(null);

export const AccordionItemProvider: Provider<UseAccordionItemContext | null> =
  AccordionItemContext.Provider;

/**
 * Reads the `useAccordionItem` result provided by `AccordionItem`.
 * Returns `null` outside a Provider when `strict` is `false`.
 */
export function useAccordionItemContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseAccordionItemContext | null : UseAccordionItemContext {
  const context = useContext(AccordionItemContext);

  if (!context && strict) {
    throw new Error("useAccordionItemContext must be used within an AccordionItem");
  }

  return context as UseAccordionItemContext;
}
