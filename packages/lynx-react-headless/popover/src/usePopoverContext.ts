import {
  createContext,
  createElement,
  useContext,
  useMemo,
  useSyncExternalStore,
  type Provider,
  type ProviderProps,
} from "@lynx-js/react";
import { PopoverPartsContext, usePopoverParts } from "./popoverParts.js";
import type { PopoverPositionSnapshot, UsePopoverReturn } from "./usePopover.js";

export interface UsePopoverContext extends UsePopoverReturn {}

const PopoverContext = createContext<UsePopoverContext | null>(null);

/**
 * Passes the `usePopover` result to descendants. Arrow and CloseButton receive a separate value without
 * the open state.
 */
// A function component taking Context Provider props; the public type stays `Provider`.
export const PopoverProvider = function PopoverProvider({
  value,
  children,
}: ProviderProps<UsePopoverContext | null>) {
  const side = value?.side;
  const arrowRef = value?.arrowRef;
  const requestPositionUpdate = value?.requestPositionUpdate;
  const positionStore = value?.positionStore;
  const setOpen = value?.setOpen;

  const parts = useMemo(
    () =>
      side && arrowRef && requestPositionUpdate && positionStore && setOpen
        ? { side, arrowRef, requestPositionUpdate, positionStore, setOpen }
        : null,
    [side, arrowRef, requestPositionUpdate, positionStore, setOpen],
  );

  return createElement(
    PopoverContext.Provider,
    { value },
    createElement(PopoverPartsContext.Provider, { value: parts }, children),
  );
} as unknown as Provider<UsePopoverContext | null>;

/**
 * Reads the `usePopover` result provided by PopoverRoot.
 * With `strict: false`, returns `null` outside the Provider.
 */
export function usePopoverContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UsePopoverContext | null : UsePopoverContext {
  const context = useContext(PopoverContext);

  if (!context && strict) {
    throw new Error("usePopoverContext must be used within a PopoverRoot");
  }

  return context as UsePopoverContext;
}

/**
 * Subscribes to the nearest popover's position and measured rects. These can change every frame while
 * open, so read them only in elements that render the position. Re-renders only when `selector` returns a
 * different value, so select only what you need.
 */
export function usePopoverPosition(): PopoverPositionSnapshot;
export function usePopoverPosition<T>(selector: (snapshot: PopoverPositionSnapshot) => T): T;

export function usePopoverPosition<T>(
  selector: (snapshot: PopoverPositionSnapshot) => T = (snapshot) => snapshot as T,
): T {
  const { positionStore } = usePopoverParts();
  return useSyncExternalStore(positionStore.subscribe, () => selector(positionStore.getSnapshot()));
}
