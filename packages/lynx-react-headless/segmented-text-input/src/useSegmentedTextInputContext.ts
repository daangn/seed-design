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
  getSegmentedTextInputInstance,
  type SegmentedTextInputInstance,
} from "./segmentedTextInputParts.js";
import type { UseSegmentedTextInputReturn } from "./useSegmentedTextInput.js";

export interface UseSegmentedTextInputContext extends UseSegmentedTextInputReturn {}

const SegmentedTextInputContext = createContext<UseSegmentedTextInputContext | null>(null);

/**
 * Holds the primitive instance instead of the values and flags so the object stays the same when
 * they change; each segment subscribes to its own slot.
 */
type SegmentDependencies = Pick<
  UseSegmentedTextInputContext,
  | "rootRef"
  | "claimSegment"
  | "releaseSegment"
  | "getSegmentIndex"
  | "updateSegment"
  | "setSegmentValues"
  | "distribute"
  | "focusSegment"
  | "setSegmentFocused"
> & { instance: SegmentedTextInputInstance };

const SegmentDependenciesContext = createContext<SegmentDependencies | null>(null);

export const SegmentedTextInputProvider: Provider<UseSegmentedTextInputContext | null> = memo(
  function SegmentedTextInputProvider({
    value,
    children,
  }: ProviderProps<UseSegmentedTextInputContext | null>) {
    return createElement(
      SegmentedTextInputContext.Provider,
      { value },
      createElement(SegmentDependenciesProvider, { value }, children),
    );
  },
);

function SegmentDependenciesProvider({
  value,
  children,
}: ProviderProps<UseSegmentedTextInputContext | null>) {
  const {
    rootRef,
    claimSegment,
    releaseSegment,
    getSegmentIndex,
    updateSegment,
    setSegmentValues,
    distribute,
    focusSegment,
    setSegmentFocused,
  } = value ?? {};

  const instance = value ? getSegmentedTextInputInstance(value) : undefined;

  const dependencies = useMemo<SegmentDependencies | null>(() => {
    if (!instance) return null;

    // All fields originate from the same `value`, so if `instance` exists the rest are defined.
    return {
      instance,
      rootRef,
      claimSegment,
      releaseSegment,
      getSegmentIndex,
      updateSegment,
      setSegmentValues,
      distribute,
      focusSegment,
      setSegmentFocused,
    } as SegmentDependencies;
  }, [
    instance,
    rootRef,
    claimSegment,
    releaseSegment,
    getSegmentIndex,
    updateSegment,
    setSegmentValues,
    distribute,
    focusSegment,
    setSegmentFocused,
  ]);

  return createElement(SegmentDependenciesContext.Provider, { value: dependencies }, children);
}

/** @internal */
export function useSegmentedTextInputSegmentDependencies(): SegmentDependencies {
  const context = useContext(SegmentDependenciesContext);

  if (!context) {
    throw new Error("SegmentedTextInput parts must be used within SegmentedTextInputRoot.");
  }

  return context;
}

/**
 * `SegmentedTextInputRoot`가 내려준 `useSegmentedTextInput` 결과를 하위 요소에서 읽습니다.
 * 값이 바뀔 때마다 다시 렌더링하므로, Segment 하나의 값만 필요하면 `valuesStore`를 구독합니다.
 * `strict: false`이면 Provider 밖에서 `null`을 반환합니다.
 */
export function useSegmentedTextInputContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseSegmentedTextInputContext | null : UseSegmentedTextInputContext {
  const context = useContext(SegmentedTextInputContext);

  if (!context && strict) {
    throw new Error("SegmentedTextInput parts must be used within SegmentedTextInputRoot.");
  }

  return context as UseSegmentedTextInputContext;
}
