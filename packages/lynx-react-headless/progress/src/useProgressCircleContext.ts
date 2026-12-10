import { createContext, useContext, type Provider } from "@lynx-js/react";
import type { UseProgressReturn } from "./useProgress.js";

export interface UseProgressCircleContext extends UseProgressReturn {}

const ProgressCircleContext = createContext<UseProgressCircleContext | null>(null);

export const ProgressCircleProvider: Provider<UseProgressCircleContext | null> =
  ProgressCircleContext.Provider;

/**
 * Reads the `useProgress` result provided by `ProgressCircleRoot`.
 * Returns `null` outside a Provider when `strict` is `false`.
 */
export function useProgressCircleContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseProgressCircleContext | null : UseProgressCircleContext {
  const context = useContext(ProgressCircleContext);

  if (!context && strict) {
    throw new Error("useProgressCircleContext must be used within a ProgressCircleRoot");
  }

  return context as UseProgressCircleContext;
}
