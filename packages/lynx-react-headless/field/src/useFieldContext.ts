import { createContext, useContext, type Provider } from "@lynx-js/react";
import type { UseFieldReturn } from "./useField.js";

export interface UseFieldContext extends UseFieldReturn {}

const FieldContext = createContext<UseFieldContext | null>(null);

export const FieldProvider: Provider<UseFieldContext | null> = FieldContext.Provider;

/**
 * Reads the `useField` result provided by `FieldRoot` from a descendant.
 * With `strict: false` it returns `null` outside the Provider, for inputs that also work without a Field.
 */
export function useFieldContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseFieldContext | null : UseFieldContext {
  const context = useContext(FieldContext);

  if (!context && strict) {
    throw new Error("useFieldContext must be used within a FieldRoot");
  }

  return context as UseFieldContext;
}
