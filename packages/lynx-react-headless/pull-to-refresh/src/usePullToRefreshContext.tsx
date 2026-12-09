import { createContext, useContext, useMemo, type Provider } from "@lynx-js/react";
import type { UsePullToRefreshContext } from "./usePullToRefresh";

export type { UsePullToRefreshContext } from "./usePullToRefresh";
const Context = createContext<UsePullToRefreshContext | null>(null);
export const PullToRefreshProvider: Provider<UsePullToRefreshContext | null> = Context.Provider;

export function usePullToRefreshContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UsePullToRefreshContext | null : UsePullToRefreshContext {
  const context = useContext(Context);
  if (!context && strict) throw new Error("PullToRefresh.Root 내부에서 사용해야 합니다.");
  return context as T extends false ? UsePullToRefreshContext | null : UsePullToRefreshContext;
}

/**
 * @platform Lynx
 * Call inside Root and spread the returned props onto the native view to protect.
 * Setting a separate main-thread:bindtouchstart on that view overrides the protection handler.
 * Unlike the React preventPull attribute object, this requires a hook call.
 */
export function usePullToRefreshPreventPull() {
  const { prevented } = usePullToRefreshContext();

  return useMemo(
    () => ({
      "main-thread:bindtouchstart": () => {
        "main thread";
        prevented.current = true;
      },
    }),
    [prevented],
  );
}
