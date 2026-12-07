import { createContext, useContext, type Context } from "@lynx-js/react";
import type { UseMenuReturn } from "./useMenu.js";

export type MenuItemActions = Pick<UseMenuReturn, "disabled" | "setOpen">;

// 항목은 `disabled`·`setOpen`만 쓴다. 전체 context를 구독하면 열림·위치가 바뀔 때마다 항목 수만큼 commit이 생긴다.
export const MenuItemActionsContext: Context<MenuItemActions | null> =
  createContext<MenuItemActions | null>(null);

export function useMenuItemActions(): MenuItemActions {
  const actions = useContext(MenuItemActionsContext);
  if (!actions) {
    throw new Error("useMenuContext must be used within a MenuRoot");
  }
  return actions;
}
