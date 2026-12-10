import {
  createContext,
  createElement,
  useContext,
  useMemo,
  type Provider,
  type ProviderProps,
} from "@lynx-js/react";
import { MenuItemActionsContext } from "./menuItemActions.js";
import type { UseMenuReturn } from "./useMenu.js";

export interface UseMenuContext extends UseMenuReturn {}

const MenuContext = createContext<UseMenuContext | null>(null);

// A function component that takes the same props as a Context Provider. The public type stays the existing `Provider`.
/** `useMenu` 결과를 하위 요소에 전달합니다. 항목에는 `disabled`·`setOpen`만 따로 전달합니다. */
export const MenuProvider = function MenuProvider({
  value,
  children,
}: ProviderProps<UseMenuContext | null>) {
  const disabled = value?.disabled;
  const setOpen = value?.setOpen;

  const actions = useMemo(
    () => (disabled === undefined || setOpen === undefined ? null : { disabled, setOpen }),
    [disabled, setOpen],
  );

  return createElement(
    MenuContext.Provider,
    { value },
    createElement(MenuItemActionsContext.Provider, { value: actions }, children),
  );
} as unknown as Provider<UseMenuContext | null>;

/**
 * MenuRoot가 내려준 `useMenu` 결과를 하위 요소에서 읽습니다.
 * `strict: false`이면 Provider 밖에서 `null`을 반환합니다.
 */
export function useMenuContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseMenuContext | null : UseMenuContext {
  const context = useContext(MenuContext);

  if (!context && strict) {
    throw new Error("useMenuContext must be used within a MenuRoot");
  }

  return context as UseMenuContext;
}
