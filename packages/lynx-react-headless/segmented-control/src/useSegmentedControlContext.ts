import {
  createContext,
  createElement,
  memo,
  useContext,
  useMemo,
  type Provider,
  type ProviderProps,
} from "@lynx-js/react";
import {
  getSegmentedControlInstance,
  useCurrentSegmentedControlContext,
} from "./segmentedControlParts.js";
import type { UseSegmentedControlReturn } from "./useSegmentedControl.js";

export interface UseSegmentedControlContext extends UseSegmentedControlReturn {}

const SegmentedControlContext = createContext<UseSegmentedControlContext | null>(null);

type SegmentedControlInstance = NonNullable<ReturnType<typeof getSegmentedControlInstance>>;

interface ItemDependencies extends Pick<
  UseSegmentedControlContext,
  "valueStore" | "disabled" | "registerItem"
> {
  /** `undefined` when the Provider value was not created by `useSegmentedControl`. */
  instance: SegmentedControlInstance | undefined;
  /** `select` is the user selection path and never deselects. */
  api: SegmentedControlInstance["api"];
}

/** Keeps the same object across selection changes so items do not re-render with the group value. */
const ItemDependenciesContext = createContext<ItemDependencies | null>(null);

export const SegmentedControlProvider: Provider<UseSegmentedControlContext | null> = memo(
  function SegmentedControlProvider({
    value,
    children,
  }: ProviderProps<UseSegmentedControlContext | null>) {
    const { valueStore, disabled, registerItem, setValue } = value ?? {};

    const dependencies = useMemo<ItemDependencies | null>(() => {
      if (!valueStore || disabled === undefined || !registerItem || !setValue) return null;
      const instance = getSegmentedControlInstance({ setValue });

      const select = (next: string) => {
        "background only";
        if (valueStore.getSnapshot() === next) return false;
        setValue(next);
        return true;
      };

      const api = instance
        ? instance.api
        : { setValue: (next: string | undefined) => next !== undefined && select(next), select };

      return { valueStore, disabled, registerItem, instance, api };
    }, [valueStore, disabled, registerItem, setValue]);

    return createElement(
      SegmentedControlContext.Provider,
      { value },
      createElement(ItemDependenciesContext.Provider, { value: dependencies }, children),
    );
  },
);

/** @internal */
export function useSegmentedControlItemDependencies(): ItemDependencies {
  const context = useContext(ItemDependenciesContext);

  if (!context) {
    throw new Error("useSegmentedControlContext must be used within a SegmentedControlRoot");
  }

  return context;
}

/**
 * `SegmentedControlRoot`가 내려준 `useSegmentedControl` 결과를 하위 요소에서 읽습니다.
 * `strict: false`이면 Provider 밖에서 `null`을 반환합니다.
 */
export function useSegmentedControlContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseSegmentedControlContext | null : UseSegmentedControlContext {
  const context = useContext(SegmentedControlContext);

  if (!context && strict) {
    throw new Error("useSegmentedControlContext must be used within a SegmentedControlRoot");
  }

  return useCurrentSegmentedControlContext(context) as UseSegmentedControlContext;
}
