import {
  createContext,
  createElement,
  memo,
  useContext,
  useMemo,
  type Provider,
  type ProviderProps,
} from "@lynx-js/react";
import type { UseTabsReturn } from "./useTabs.js";

export interface UseTabsContext extends UseTabsReturn {}

const TabsContext = createContext<UseTabsContext | null>(null);

type TriggerContextValue = Pick<
  UseTabsContext,
  | "valueStore"
  | "visualValueStore"
  | "registerTrigger"
  | "updateTriggerDisabled"
  | "updateTriggerWidth"
  | "selectValue"
>;

type ContentContextValue = Pick<UseTabsContext, "valueStore" | "items" | "registerContent">;

// 두 context는 선택이 바뀌어도 같은 객체를 유지해 Trigger·Content가 선택 값 변경으로 함께 렌더링되지 않게 한다.
const TriggerContext = createContext<TriggerContextValue | null>(null);
const ContentContext = createContext<ContentContextValue | null>(null);

export const TabsProvider: Provider<UseTabsContext | null> = memo(function TabsProvider({
  value,
  children,
}: ProviderProps<UseTabsContext | null>) {
  const {
    valueStore,
    visualValueStore,
    items,
    registerTrigger,
    registerContent,
    updateTriggerDisabled,
    updateTriggerWidth,
    selectValue,
  } = value ?? {};
  const trigger = useMemo<TriggerContextValue | null>(() => {
    if (
      !valueStore ||
      !visualValueStore ||
      !registerTrigger ||
      !updateTriggerDisabled ||
      !updateTriggerWidth ||
      !selectValue
    ) {
      return null;
    }
    return {
      valueStore,
      visualValueStore,
      registerTrigger,
      updateTriggerDisabled,
      updateTriggerWidth,
      selectValue,
    };
  }, [
    valueStore,
    visualValueStore,
    registerTrigger,
    updateTriggerDisabled,
    updateTriggerWidth,
    selectValue,
  ]);
  const content = useMemo<ContentContextValue | null>(() => {
    if (!valueStore || !items || !registerContent) return null;
    return { valueStore, items, registerContent };
  }, [valueStore, items, registerContent]);
  return createElement(
    TabsContext.Provider,
    { value },
    createElement(
      TriggerContext.Provider,
      { value: trigger },
      createElement(ContentContext.Provider, { value: content }, children),
    ),
  );
});

export function useTabsTriggerState(): TriggerContextValue {
  const context = useContext(TriggerContext);
  if (!context) throw new Error("useTabsTriggerState must be used within a Tabs");
  return context;
}

export function useTabsContentState(): ContentContextValue {
  const context = useContext(ContentContext);
  if (!context) throw new Error("useTabsContentState must be used within a Tabs");
  return context;
}

/**
 * `TabsRoot`가 내려준 `useTabs` 결과를 하위 요소에서 읽습니다.
 * 선택 값이 바뀔 때마다 렌더링되므로 선택 여부만 필요하면 `valueStore`를 구독합니다.
 * `strict: false`이면 Provider 밖에서 `null`을 반환합니다.
 */
export function useTabsContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseTabsContext | null : UseTabsContext {
  const context = useContext(TabsContext);
  if (!context && strict) {
    throw new Error("useTabsContext must be used within a Tabs");
  }
  return context as UseTabsContext;
}
