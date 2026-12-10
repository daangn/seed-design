import { createContext, useContext, type Provider } from "@lynx-js/react";
import type { UseQuantityPickerReturn } from "./useQuantityPicker.js";

export interface UseQuantityPickerContext extends UseQuantityPickerReturn {}

const QuantityPickerContext = createContext<UseQuantityPickerContext | null>(null);

export const QuantityPickerProvider: Provider<UseQuantityPickerContext | null> =
  QuantityPickerContext.Provider;

/**
 * Reads the `useQuantityPicker` result provided by `QuantityPickerRoot`.
 * Returns `null` outside a Provider when `strict` is `false`.
 */
export function useQuantityPickerContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseQuantityPickerContext | null : UseQuantityPickerContext {
  const context = useContext(QuantityPickerContext);

  if (!context && strict) {
    throw new Error("useQuantityPickerContext must be used within a QuantityPickerRoot");
  }

  return context as UseQuantityPickerContext;
}
