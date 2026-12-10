import {
  createContext,
  createElement,
  memo,
  useContext,
  useMemo,
  type Provider,
  type ProviderProps,
} from "@lynx-js/react";
import type { UseSegmentedTextInputReturn } from "./useSegmentedTextInput.js";

export interface UseSegmentedTextInputContext extends UseSegmentedTextInputReturn {}

const SegmentedTextInputContext = createContext<UseSegmentedTextInputContext | null>(null);

type SegmentDependencies = Omit<UseSegmentedTextInputContext, "values">;

/** Keeps a stable object identity across value updates so segments do not rerender when another segment changes. */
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
    valuesStore,
    focused,
    required,
    disabled,
    readOnly,
    invalid,
    claimSegment,
    releaseSegment,
    getSegmentIndex,
    updateSegment,
    setSegmentValues,
    distribute,
    focusSegment,
    setSegmentFocused,
  } = value ?? {};

  const dependencies = useMemo<SegmentDependencies | null>(() => {
    if (!valuesStore) return null;

    // All fields originate from the same `value`, so if `valuesStore` exists the rest are defined.
    return {
      rootRef,
      valuesStore,
      focused,
      required,
      disabled,
      readOnly,
      invalid,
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
    rootRef,
    valuesStore,
    focused,
    required,
    disabled,
    readOnly,
    invalid,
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

export function useSegmentedTextInputSegmentDependencies(): SegmentDependencies {
  const context = useContext(SegmentDependenciesContext);

  if (!context) {
    throw new Error("SegmentedTextInput parts must be used within SegmentedTextInputRoot.");
  }

  return context;
}

/**
 * Reads the `useSegmentedTextInput` state provided by `SegmentedTextInputRoot`.
 * Rerenders on any value change; subscribe to `valuesStore` if you only need one segment's value.
 * Returns `null` outside the Provider when `strict: false`.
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
