import { createContext, useContext, type Context } from "@lynx-js/react";
import type { UseMenuReturn } from "./useMenu.js";

/** @internal */
export type MenuItemActions = Pick<UseMenuReturn, "disabled" | "setOpen">;

// Items only use `disabled` and `setOpen`. Subscribing to the whole context would commit once per item on every open or position change.
/** @internal */
export const MenuItemActionsContext: Context<MenuItemActions | null> =
  createContext<MenuItemActions | null>(null);

/** @internal */
export function useMenuItemActions(): MenuItemActions {
  const actions = useContext(MenuItemActionsContext);

  if (!actions) {
    throw new Error("useMenuContext must be used within a MenuRoot");
  }

  return actions;
}
