import {
  createContext,
  createElement,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
} from "@lynx-js/react";
import type { UseSelectReturn } from "./useSelect.js";

export interface UseSelectContext extends UseSelectReturn {}

/**
 * Values that items read. They stay the same when the open or position state changes, so items do
 * not re-render.
 */
export type SelectItemsContextValue = Pick<
  UseSelectReturn,
  "value" | "disabled" | "readOnly" | "selectValue" | "registerItem" | "unregisterItem"
>;

/**
 * Holds `valueStore` instead of the selected value so the object stays the same when the selection
 * changes.
 */
type ItemDependencies = Omit<SelectItemsContextValue, "value"> &
  Pick<UseSelectReturn, "valueStore">;

const SelectContext = createContext<UseSelectContext | null>(null);
const SelectItemsContext = createContext<ItemDependencies | null>(null);

export interface SelectProviderProps {
  value: UseSelectContext;
  children?: ReactNode;
}

/**
 * Passes the `useSelect` result to descendants. Items receive a separate value without the open,
 * position, and selection state. If every item re-rendered on each open or selection, ReactLynx
 * commits (`rLynxChange`) would grow with the item count.
 */
export function SelectProvider({ value, children }: SelectProviderProps): ReactElement {
  const { valueStore, disabled, readOnly, selectValue, registerItem, unregisterItem } = value;

  const items = useMemo<ItemDependencies>(
    () => ({ valueStore, disabled, readOnly, selectValue, registerItem, unregisterItem }),
    [valueStore, disabled, readOnly, selectValue, registerItem, unregisterItem],
  );

  return createElement(
    SelectContext.Provider,
    { value },
    createElement(SelectItemsContext.Provider, { value: items }, children),
  );
}

/**
 * Reads the `useSelect` result that SelectRoot passes down from descendants. With `strict: false`,
 * returns `null` outside the Provider.
 */
export function useSelectContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseSelectContext | null : UseSelectContext {
  const context = useContext(SelectContext);

  if (!context && strict) {
    throw new Error("useSelectContext must be used within a SelectRoot");
  }

  return context as UseSelectContext;
}

export function useSelectItemDependencies(): ItemDependencies {
  const context = useContext(SelectItemsContext);
  if (!context) throw new Error("useSelectItemsContext must be used within a SelectRoot");
  return context;
}

/**
 * Values that items read. Throws outside SelectRoot. Re-renders whenever the selected value
 * changes, so subscribe to `useSelectContext().valueStore` when only selection state is needed.
 */
export function useSelectItemsContext(): SelectItemsContextValue {
  const dependencies = useSelectItemDependencies();
  const { valueStore } = dependencies;
  const value = useSyncExternalStore(valueStore.subscribe, valueStore.getSnapshot);

  return useMemo(() => {
    const { disabled, readOnly, selectValue, registerItem, unregisterItem } = dependencies;
    return { value, disabled, readOnly, selectValue, registerItem, unregisterItem };
  }, [dependencies, value]);
}
