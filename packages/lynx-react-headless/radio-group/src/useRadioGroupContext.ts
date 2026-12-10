import {
  createContext,
  createElement,
  memo,
  useContext,
  useMemo,
  type Provider,
  type ProviderProps,
} from "@lynx-js/react";
import { getRadioGroupInstance, useCurrentRadioGroupContext } from "./radioGroupParts.js";
import type { UseRadioGroupReturn } from "./useRadioGroup.js";

export interface UseRadioGroupContext extends UseRadioGroupReturn {}

const RadioGroupContext = createContext<UseRadioGroupContext | null>(null);

type RadioGroupInstance = NonNullable<ReturnType<typeof getRadioGroupInstance>>;

interface ItemDependencies extends Pick<UseRadioGroupContext, "valueStore" | "disabled"> {
  /** `undefined` when the Provider value was not created by `useRadioGroup`. */
  instance: RadioGroupInstance | undefined;
  /** User selection path. Never deselects. */
  select: (value: string) => void;
}

/** Keeps the same object across selection changes so items do not re-render with the group value. */
const ItemDependenciesContext = createContext<ItemDependencies | null>(null);

export const RadioGroupProvider: Provider<UseRadioGroupContext | null> = memo(
  function RadioGroupProvider({ value, children }: ProviderProps<UseRadioGroupContext | null>) {
    const { valueStore, disabled, setValue } = value ?? {};

    const dependencies = useMemo<ItemDependencies | null>(() => {
      if (!valueStore || disabled === undefined || !setValue) return null;
      const instance = getRadioGroupInstance({ setValue });

      const select = instance
        ? (next: string) => {
            "background only";
            instance.api.select(next);
          }
        : (next: string) => {
            "background only";
            if (valueStore.getSnapshot() !== next) setValue(next);
          };

      return { valueStore, disabled, instance, select };
    }, [valueStore, disabled, setValue]);

    return createElement(
      RadioGroupContext.Provider,
      { value },
      createElement(ItemDependenciesContext.Provider, { value: dependencies }, children),
    );
  },
);

export function useRadioGroupItemDependencies(): ItemDependencies {
  const context = useContext(ItemDependenciesContext);
  if (!context) throw new Error("useRadioGroupContext must be used within a RadioGroupRoot");
  return context;
}

/**
 * Reads the `useRadioGroup` result provided by `RadioGroupRoot`.
 * Re-renders whenever the selected value changes; subscribe to `valueStore` when only whether an
 * element is selected matters.
 * Returns `null` outside a Provider when `strict` is `false`.
 */
export function useRadioGroupContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseRadioGroupContext | null : UseRadioGroupContext {
  const context = useContext(RadioGroupContext);

  if (!context && strict) {
    throw new Error("useRadioGroupContext must be used within a RadioGroupRoot");
  }

  return useCurrentRadioGroupContext(context) as UseRadioGroupContext;
}
