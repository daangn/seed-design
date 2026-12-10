import { createContext, useContext, type Provider } from "@lynx-js/react";
import type { UseToggleReturn } from "./useToggle.js";

export interface UseToggleContext extends UseToggleReturn {}

const ToggleContext = createContext<UseToggleContext | null>(null);

export const ToggleProvider: Provider<UseToggleContext | null> = ToggleContext.Provider;

/**
 * Reads the `useToggle` return value provided by `ToggleRoot`.
 * Returns `null` outside a Provider when `strict` is `false`.
 */
export function useToggleContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseToggleContext | null : UseToggleContext {
  const context = useContext(ToggleContext);

  if (!context && strict) {
    throw new Error("useToggleContext must be used within a ToggleRoot");
  }

  return context as UseToggleContext;
}
