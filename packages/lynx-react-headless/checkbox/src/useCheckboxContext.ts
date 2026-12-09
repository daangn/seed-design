import { createContext, useContext, type Provider } from "@lynx-js/react";
import type { UseCheckboxReturn } from "./useCheckbox.js";

export interface UseCheckboxContext extends UseCheckboxReturn {}

const CheckboxContext = createContext<UseCheckboxContext | null>(null);

export const CheckboxProvider: Provider<UseCheckboxContext | null> = CheckboxContext.Provider;

/**
 * Reads the `useCheckbox` result provided by `CheckboxRoot` in descendant elements.
 * Returns `null` outside the Provider when `strict: false`.
 */
export function useCheckboxContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseCheckboxContext | null : UseCheckboxContext {
  const context = useContext(CheckboxContext);

  if (!context && strict) {
    throw new Error("useCheckboxContext must be used within a CheckboxRoot");
  }

  return context as UseCheckboxContext;
}
