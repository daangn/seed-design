import type { Primitive, PrimitiveInstance, SlotFn } from "@seed-design/headless-core";
import {
  useCallback,
  useEffect,
  useInsertionEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

// React 18 warns when `useLayoutEffect` runs during server rendering.
const useIsomorphicLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

function shallowEqual<T extends object>(a: T, b: T): boolean {
  if (Object.is(a, b)) return true;
  const aKeys = Object.keys(a);
  if (aKeys.length !== Object.keys(b).length) return false;
  return aKeys.every((key) => key in b && Object.is(Reflect.get(a, key), Reflect.get(b, key)));
}

/** @internal */
export interface UsePrimitiveReturn<Options, State, Api, Selected = State> {
  instance: PrimitiveInstance<Options, State, Api>;
  api: Api;
  state: Selected;
}

/**
 * `primitive` is captured once on mount; changing it across renders has no effect.
 * @internal
 */
export function usePrimitive<Options, State extends object, Api, Slots, Details>(
  primitive: Primitive<Options, State, Api, Slots, Details>,
  options: Options,
): UsePrimitiveReturn<Options, State, Api, State>;

/**
 * `primitive` is captured once on mount; changing it across renders has no effect.
 * @internal
 */
export function usePrimitive<Options, State extends object, Api, Slots, Details, Selected>(
  primitive: Primitive<Options, State, Api, Slots, Details>,
  options: Options,
  selector: (state: State) => Selected,
  isEqual?: (a: Selected, b: Selected) => boolean,
): UsePrimitiveReturn<Options, State, Api, Selected>;

/** @internal */
export function usePrimitive<Options, State extends object, Api, Slots, Details, Selected>(
  primitive: Primitive<Options, State, Api, Slots, Details>,
  options: Options,
  selector?: (state: State) => Selected,
  isEqual: (a: Selected, b: Selected) => boolean = Object.is,
): UsePrimitiveReturn<Options, State, Api, State | Selected> {
  const [instance] = useState(() => primitive.create(options));

  const optionsRef = useRef(options);
  optionsRef.current = options;

  const selectorRef = useRef(selector);
  selectorRef.current = selector;

  const isEqualRef = useRef(isEqual);
  isEqualRef.current = isEqual;

  const snapshotRef = useRef<{ hasValue: true; value: State | Selected } | { hasValue: false }>({
    hasValue: false,
  });

  // Resolve against the current render's options so controlled updates are reflected
  // immediately without waiting for the layout effect or triggering an extra render.
  const getSnapshot = useCallback((): State | Selected => {
    const resolved = instance.resolve(optionsRef.current);
    const currentSelector = selectorRef.current;

    if (!currentSelector) {
      if (
        snapshotRef.current.hasValue &&
        shallowEqual(snapshotRef.current.value as State, resolved)
      ) {
        return snapshotRef.current.value;
      }

      snapshotRef.current = { hasValue: true, value: resolved };
      return resolved;
    }

    const next = currentSelector(resolved);

    if (
      snapshotRef.current.hasValue &&
      isEqualRef.current(snapshotRef.current.value as Selected, next)
    ) {
      return snapshotRef.current.value;
    }

    snapshotRef.current = { hasValue: true, value: next };
    return next;
  }, [instance]);

  const syncingSnapshotRef = useRef<{ active: true; value: State | Selected } | { active: false }>({
    active: false,
  });

  // Skip self-notifications during `syncControlled` only when the post-sync snapshot
  // still matches what this render already produced; if `clearPending` reverted a
  // rejected controlled change, forward the notification so React corrects it before paint.
  const subscribe = useCallback(
    (listener: () => void) =>
      instance.subscribe(() => {
        if (
          syncingSnapshotRef.current.active &&
          Object.is(syncingSnapshotRef.current.value, getSnapshot())
        ) {
          return;
        }

        listener();
      }),
    [instance, getSnapshot],
  );

  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  // Apply options at commit, before any layout effect, so child layout effects in the
  // same commit read the new controlled values. Discarded renders never reach this.
  useInsertionEffect(() => {
    instance.setOptions(options);
  });

  // `syncControlled` may notify, which must not happen inside an insertion effect.
  useIsomorphicLayoutEffect(() => {
    syncingSnapshotRef.current = { active: true, value: state };

    try {
      instance.syncControlled();
    } finally {
      syncingSnapshotRef.current = { active: false };
    }
  });

  return { instance, api: instance.api, state };
}

/** @internal */
export function usePrimitiveSelector<Options, State extends object, Api, Selected>(
  instance: PrimitiveInstance<Options, State, Api>,
  selector: (state: State, options: Options) => Selected,
  isEqual: (a: Selected, b: Selected) => boolean = Object.is,
): Selected {
  const selectorRef = useRef(selector);
  selectorRef.current = selector;

  const isEqualRef = useRef(isEqual);
  isEqualRef.current = isEqual;

  const snapshotRef = useRef<{ hasValue: true; value: Selected } | { hasValue: false }>({
    hasValue: false,
  });

  const getSnapshot = useCallback(() => {
    const next = selectorRef.current(instance.get(), instance.options());

    if (snapshotRef.current.hasValue && isEqualRef.current(snapshotRef.current.value, next)) {
      return snapshotRef.current.value;
    }

    snapshotRef.current = { hasValue: true, value: next };
    return next;
  }, [instance]);

  return useSyncExternalStore(instance.subscribe, getSnapshot, getSnapshot);
}

/**
 * Subscribes to a single slot of a primitive instance using shallow equality.
 * Slot functions must return flat objects with primitive or referentially stable values.
 * @internal
 */
export function useSlotState<
  Options,
  State extends object,
  Api,
  Slots extends Record<string, SlotFn<Options, State>>,
  Details,
  Slot extends keyof Slots,
>(
  primitive: Primitive<Options, State, Api, Slots, Details>,
  slot: Slot,
  instance: PrimitiveInstance<Options, State, Api>,
  key = "",
): ReturnType<Slots[Slot]> {
  const slotFn = primitive.definition.slots[slot];

  return usePrimitiveSelector(
    instance,
    (state, options) => slotFn(state, options, key) as ReturnType<Slots[Slot]>,
    shallowEqual,
  );
}
