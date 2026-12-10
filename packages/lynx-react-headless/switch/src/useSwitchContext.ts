import { createContext, useContext, type Provider } from "@lynx-js/react";
import type { UseSwitchReturn } from "./useSwitch.js";

export interface UseSwitchContext extends UseSwitchReturn {}

const SwitchContext = createContext<UseSwitchContext | null>(null);

export const SwitchProvider: Provider<UseSwitchContext | null> = SwitchContext.Provider;

/**
 * Reads the `useSwitch` return value provided by `SwitchRoot`.
 * Returns `null` outside a Provider when `strict` is `false`.
 */
export function useSwitchContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseSwitchContext | null : UseSwitchContext {
  const context = useContext(SwitchContext);

  if (!context && strict) {
    throw new Error("useSwitchContext must be used within a SwitchRoot");
  }

  return context as UseSwitchContext;
}
