import { createContext, useContext, type Provider } from "@lynx-js/react";
import type { UseRadioGroupItemReturn } from "./useRadioGroupItem.js";

export interface UseRadioGroupItemContext extends UseRadioGroupItemReturn {}

const RadioGroupItemContext = createContext<UseRadioGroupItemContext | null>(null);

export const RadioGroupItemProvider: Provider<UseRadioGroupItemContext | null> =
  RadioGroupItemContext.Provider;

/**
 * Reads the `useRadioGroupItem` result provided by `RadioGroupItem`.
 * Returns `null` outside a Provider when `strict` is `false`.
 */
export function useRadioGroupItemContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseRadioGroupItemContext | null : UseRadioGroupItemContext {
  const context = useContext(RadioGroupItemContext);

  if (!context && strict) {
    throw new Error("useRadioGroupItemContext must be used within a RadioGroupItem");
  }

  return context as UseRadioGroupItemContext;
}
