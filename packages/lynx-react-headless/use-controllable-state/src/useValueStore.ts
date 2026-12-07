import { useEffect, useState } from "@lynx-js/react";

/** `useSyncExternalStore`에 넘길 수 있는 값 구독 store입니다. */
export interface ValueStore<T> {
  getSnapshot: () => T;
  subscribe: (listener: () => void) => () => void;
}

function createValueStore<T>(initialValue: T) {
  let snapshot = initialValue;
  const listeners = new Set<() => void>();
  const store: ValueStore<T> = {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  return {
    store,
    set(nextValue: T) {
      snapshot = nextValue;
    },
    notify() {
      for (const listener of listeners) listener();
    },
  };
}

/**
 * 렌더링한 값을 구독하는 store를 반환합니다. store는 컴포넌트 수명 동안 같은 객체입니다.
 *
 * 값을 context로 내리면 값이 바뀔 때 모든 consumer가 렌더링됩니다. 항목마다 store를
 * `useSyncExternalStore`와 원시값 selector로 구독하면 selector 결과가 바뀐 항목만 렌더링됩니다.
 * store 값은 이 hook을 부른 컴포넌트가 렌더링될 때 바뀌므로 함께 렌더링되는 하위 요소는 새 값을 읽고,
 * 구독자 알림은 commit 뒤에 갑니다.
 */
export function useValueStore<T>(value: T): ValueStore<T> {
  const [valueStore] = useState(() => createValueStore(value));
  valueStore.set(value);

  useEffect(() => {
    "background only";
    valueStore.notify();
  }, [valueStore, value]);

  return valueStore.store;
}
