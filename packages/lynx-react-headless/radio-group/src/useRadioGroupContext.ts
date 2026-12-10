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
  /** `select` is the user selection path and never deselects. */
  api: RadioGroupInstance["api"];
}

/** Keeps the same object across selection changes so items do not re-render with the group value. */
const ItemDependenciesContext = createContext<ItemDependencies | null>(null);

export const RadioGroupProvider: Provider<UseRadioGroupContext | null> = memo(
  function RadioGroupProvider({ value, children }: ProviderProps<UseRadioGroupContext | null>) {
    const { valueStore, disabled, setValue } = value ?? {};

    const dependencies = useMemo<ItemDependencies | null>(() => {
      if (!valueStore || disabled === undefined || !setValue) return null;
      const instance = getRadioGroupInstance({ setValue });

      const select = (next: string) => {
        "background only";
        if (valueStore.getSnapshot() === next) return false;
        setValue(next);
        return true;
      };

      const api = instance ? instance.api : { setValue: select, select };

      return { valueStore, disabled, instance, api };
    }, [valueStore, disabled, setValue]);

    return createElement(
      RadioGroupContext.Provider,
      { value },
      createElement(ItemDependenciesContext.Provider, { value: dependencies }, children),
    );
  },
);

/** @internal */
export function useRadioGroupItemDependencies(): ItemDependencies {
  const context = useContext(ItemDependenciesContext);
  if (!context) throw new Error("useRadioGroupContext must be used within a RadioGroupRoot");
  return context;
}

/**
 * `RadioGroupRoot`가 내려준 `useRadioGroup` 결과를 하위 요소에서 읽습니다.
 * 선택 값이 바뀔 때마다 다시 렌더링하므로, 선택 여부만 필요하면 `valueStore`를 구독합니다.
 * `strict: false`이면 Provider 밖에서 `null`을 반환합니다.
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
