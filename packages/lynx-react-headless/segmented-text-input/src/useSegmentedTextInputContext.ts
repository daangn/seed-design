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

/** 값이 바뀌어도 같은 객체를 유지해 Segment가 다른 Segment의 값 변경으로 함께 렌더링되지 않게 합니다. */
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
    // 모든 필드가 같은 `value`에서 오므로 store가 있으면 나머지도 정의되어 있다.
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
 * `SegmentedTextInputRoot`가 내려준 `useSegmentedTextInput` 결과를 하위 요소에서 읽습니다.
 * 값이 바뀔 때마다 렌더링되므로 Segment 하나의 값만 필요하면 `valuesStore`를 구독합니다.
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
