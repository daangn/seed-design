import { createContext, useContext, type Provider } from "@lynx-js/react";
import type { UseSelectItemReturn } from "./useSelectItem.js";

export interface UseSelectItemContext extends UseSelectItemReturn {}

const SelectItemContext = createContext<UseSelectItemContext | null>(null);

export const SelectItemProvider: Provider<UseSelectItemContext | null> = SelectItemContext.Provider;

/**
 * Reads the `useSelectItem` result that SelectItem passes down (`selected`, `disabled`, `pressed`,
 * and display info) from descendants. With `strict: false`, returns `null` outside the Provider.
 */
export function useSelectItemContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseSelectItemContext | null : UseSelectItemContext {
  const context = useContext(SelectItemContext);

  if (!context && strict) {
    throw new Error("useSelectItemContext must be used within a SelectItem");
  }

  return context as UseSelectItemContext;
}
