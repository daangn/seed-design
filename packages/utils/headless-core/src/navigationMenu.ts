import { createValue } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface NavigationMenuPrimitiveOptions {
  /** The value of the open item. `null` means no item is open. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

/** @internal */
export interface NavigationMenuPrimitiveState {
  value: string | null;
}

/** @internal */
export interface NavigationMenuItemSlotState {
  open: boolean;
}

/** @internal */
export type NavigationMenuValueUpdate =
  | string
  | null
  | ((previous: string | null) => string | null);

/**
 * Which item of a navigation menu is open; at most one is. Item `disabled` is enforced by platform
 * adapters because it is not a menu option.
 * @internal
 */
export const navigationMenuPrimitive = /*#__PURE__*/ (() =>
  primitive<NavigationMenuPrimitiveOptions>("navigation-menu")
    .use(createValue("value", { fallback: null as string | null }))
    .define({
      api: ({ value }) => ({
        /** Accepts an updater, which receives the value including a change the owner has not committed. */
        setValue: (next: NavigationMenuValueUpdate) =>
          value.set(typeof next === "function" ? next(value.get()) : next),
        /**
         * Opens `item`, or closes it only while it is still the open item, so a late close of one item
         * never closes the item opened after it.
         */
        setItemOpen: (item: string, open: boolean) => {
          if (open) return value.set(item);
          return value.get() === item ? value.set(null) : false;
        },
      }),
      slots: {
        item: (state, _options, item): NavigationMenuItemSlotState => ({
          open: state.value === item,
        }),
      },
    }))();
