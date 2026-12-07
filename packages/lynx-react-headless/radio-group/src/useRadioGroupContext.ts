import {
  createContext,
  createElement,
  memo,
  useContext,
  useMemo,
  type Provider,
  type ProviderProps,
} from "@lynx-js/react";
import type { UseRadioGroupReturn } from "./useRadioGroup.js";

export interface UseRadioGroupContext extends UseRadioGroupReturn {}

const RadioGroupContext = createContext<UseRadioGroupContext | null>(null);

type ItemDependencies = Pick<UseRadioGroupContext, "valueStore" | "disabled" | "setValue">;

/** 선택이 바뀌어도 같은 객체를 유지해 Item이 선택 값 변경으로 함께 렌더링되지 않게 합니다. */
const ItemDependenciesContext = createContext<ItemDependencies | null>(null);

export const RadioGroupProvider: Provider<UseRadioGroupContext | null> = memo(
  function RadioGroupProvider({ value, children }: ProviderProps<UseRadioGroupContext | null>) {
    const { valueStore, disabled, setValue } = value ?? {};
    const dependencies = useMemo<ItemDependencies | null>(() => {
      if (!valueStore || disabled === undefined || !setValue) return null;
      return { valueStore, disabled, setValue };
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
 * `RadioGroupRoot`가 내려준 `useRadioGroup` 결과를 하위 요소에서 읽습니다.
 * 선택 값이 바뀔 때마다 렌더링되므로 선택 여부만 필요하면 `valueStore`를 구독합니다.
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
  return context as UseRadioGroupContext;
}
