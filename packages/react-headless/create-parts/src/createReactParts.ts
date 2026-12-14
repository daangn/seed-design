import type { Primitive, PrimitiveInstance } from "@seed-design/headless-core";
import {
  useCallback,
  useEffect,
  useInsertionEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  useState,
} from "react";

// React 18 warns when `useLayoutEffect` runs during server rendering.
const useIsomorphicLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

const noopSubscribe = () => () => {};

function shallowEqual<T>(left: T, right: T): boolean {
  if (Object.is(left, right)) return true;
  const a = left as object;
  const b = right as object;
  const keys = Object.keys(a);

  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => key in b && Object.is(Reflect.get(a, key), Reflect.get(b, key)))
  );
}

type SlotStateOf<Slots, Slot> = Slot extends keyof Slots
  ? Slots[Slot] extends (...args: never[]) => infer SlotState
    ? SlotState
    : never
  : never;

/** @internal */
export interface ReactPartContext<Api> {
  api: Api;
  /** The key passed to `getPart` or `usePart`, such as an item value. Empty for unkeyed parts. */
  key: string;
}

/**
 * DOM props of a part: ARIA, `data-*`, element attributes, and `on*` handlers. Components merge
 * them with user props through `mergeProps`, which runs the user handler first.
 * @internal
 */
export type ReactPartAttrs = Record<string, unknown>;

/** @internal */
export interface ReactPartBinding<SlotState, Api, Slot = string> {
  /** The core slot the part reads. Defaults to the part name, which must then be a slot name. */
  slot?: Slot;
  attrs?: (state: SlotState, context: ReactPartContext<Api>) => ReactPartAttrs;
}

// `PartSlots[Part]` is inferred from `slot`, and stays `unknown` when `slot` is omitted.
type SlotOf<Part, Slot> = unknown extends Slot ? Part : Slot;

/** @internal */
export type ReactPartBindings<Slots, Api, PartSlots> = {
  [Part in keyof PartSlots]: ReactPartBinding<
    SlotStateOf<Slots, SlotOf<Part, PartSlots[Part]>>,
    Api,
    PartSlots[Part] & keyof Slots
  >;
};

/** @internal */
export interface ReactRoot<Options, State, Api> {
  instance: PrimitiveInstance<Options, State, Api>;
  api: Api;
  /** The options of this render. */
  options: Options;
  /** The state of this render, including controlled values that `syncControlled` has not committed. */
  state: State;
}

/** @internal */
export interface ReactPart<SlotState> {
  state: SlotState;
  props: ReactPartAttrs;
}

/** @internal */
export interface ReactPartOptions {
  key?: string;
}

/** @internal */
export interface UseReactRootOptions {
  /**
   * `false` renders from the options of each render without subscribing, for a Root whose parts
   * subscribe on their own. @default true
   */
  subscribe?: boolean;
}

/** @internal */
export function createReactParts<
  Options,
  State extends object,
  Api,
  Slots extends Record<string, (state: State, options: Options, key: string) => object>,
  Details,
  const PartSlots extends Record<string, unknown>,
>(
  primitive: Primitive<Options, State, Api, Slots, Details>,
  bindings: ReactPartBindings<Slots, Api, PartSlots>,
) {
  type Instance = PrimitiveInstance<Options, State, Api>;
  type Part = (keyof PartSlots | keyof Slots) & string;
  type PartState<P> = SlotStateOf<Slots, P extends keyof PartSlots ? SlotOf<P, PartSlots[P]> : P>;

  const bindingOf = (part: string): ReactPartBinding<unknown, Api> =>
    (Reflect.get(bindings, part) as ReactPartBinding<unknown, Api> | undefined) ?? {};

  // Types cannot reject a part that omits `slot` while its name is not a slot name.
  for (const part of Object.keys(bindings)) {
    const slot = bindingOf(part).slot ?? part;

    if (!(slot in primitive.definition.slots)) {
      throw new Error(
        `Part "${part}" reads unknown slot "${slot}" of "${primitive.definition.name}"`,
      );
    }
  }

  const slotStateOf = (part: string, state: State, options: Options, key: string): object =>
    primitive.definition.slots[bindingOf(part).slot ?? part](state, options, key);

  const partOf = <P extends Part>(
    part: P,
    api: Api,
    slotState: PartState<P>,
    key: string,
  ): ReactPart<PartState<P>> => ({
    state: slotState,
    props: bindingOf(part).attrs?.(slotState, { api, key }) ?? {},
  });

  function useRoot(
    options: Options,
    { subscribe = true }: UseReactRootOptions = {},
  ): ReactRoot<Options, State, Api> {
    const [instance] = useState(() => primitive.create(options));

    const optionsRef = useRef(options);
    optionsRef.current = options;

    const snapshotRef = useRef<{ hasValue: true; value: State } | { hasValue: false }>({
      hasValue: false,
    });

    // Resolve against the options of this render so controlled values show without waiting for
    // `syncControlled` or an extra render.
    const getSnapshot = useCallback((): State => {
      const resolved = instance.resolve(optionsRef.current);

      if (snapshotRef.current.hasValue && shallowEqual(snapshotRef.current.value, resolved)) {
        return snapshotRef.current.value;
      }

      snapshotRef.current = { hasValue: true, value: resolved };
      return resolved;
    }, [instance]);

    const syncingRef = useRef<{ active: true; value: State } | { active: false }>({
      active: false,
    });

    // Skip self-notifications from `syncControlled` while the snapshot still matches this render.
    // A rejected controlled change that `clearPending` reverted must reach React before paint.
    const subscribeToInstance = useCallback(
      (listener: () => void) =>
        instance.subscribe(() => {
          if (syncingRef.current.active && Object.is(syncingRef.current.value, getSnapshot())) {
            return;
          }

          listener();
        }),
      [instance, getSnapshot],
    );

    const state = useSyncExternalStore(
      subscribe ? subscribeToInstance : noopSubscribe,
      getSnapshot,
      getSnapshot,
    );

    // Apply options at commit, before layout effects, so child layout effects in the same commit
    // read the new controlled values. Discarded renders never reach this.
    useInsertionEffect(() => {
      instance.setOptions(options);
    });

    // `syncControlled` may notify, which must not happen inside an insertion effect.
    useIsomorphicLayoutEffect(() => {
      syncingRef.current = { active: true, value: state };

      try {
        instance.syncControlled();
      } finally {
        syncingRef.current = { active: false };
      }
    });

    return { instance, api: instance.api, options, state };
  }

  function useSelector<Selected>(
    instance: Instance,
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

  /** Subscribes to one part's slot state with shallow equality. */
  function useSlotState<P extends Part>(part: P, instance: Instance, key = ""): PartState<P> {
    return useSelector(
      instance,
      (state, options) => slotStateOf(part, state, options, key) as PartState<P>,
      shallowEqual,
    );
  }

  /** Reads a part from the state of the root's render. Pure, so it also works inside prop getters. */
  function getPart<P extends Part>(
    part: P,
    root: Pick<ReactRoot<Options, State, Api>, "api" | "options" | "state">,
    { key = "" }: ReactPartOptions = {},
  ): ReactPart<PartState<P>> {
    const slotState = slotStateOf(part, root.state, root.options, key) as PartState<P>;

    return partOf(part, root.api, slotState, key);
  }

  /** Subscribes to a part on its own, for items that re-render apart from the root. */
  function usePart<P extends Part>(
    part: P,
    instance: Instance,
    { key = "" }: ReactPartOptions = {},
  ): ReactPart<PartState<P>> {
    return partOf(part, instance.api, useSlotState(part, instance, key), key);
  }

  return { useRoot, useSelector, useSlotState, getPart, usePart };
}
