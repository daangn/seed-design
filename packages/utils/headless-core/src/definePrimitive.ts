/** @internal */
export type ChangeCallback<Value, Details = undefined> =
  | ((value: Value, details?: Details) => void)
  | undefined;

/** @internal */
export interface PrimitiveContext<Options, State, Details = undefined> {
  options: () => Options;
  get: () => State;
  set: (patch: Partial<State>) => void;
  change: <Key extends keyof State>(key: Key, next: State[Key], details?: Details) => boolean;
}

/** @internal */
export interface PrimitiveDefinition<Options, State, Api, Slots, Details = undefined> {
  name: string;
  state: (options: Options) => State;
  controlled?: (options: Options) => Partial<State>;
  callbacks?: {
    [Key in keyof State]?: (options: Options) => ChangeCallback<State[Key], Details>;
  };
  /** Must be pure and return primitives or stable references for equal inputs (`shallowEqual` compares its output). */
  derive?: (previous: State, next: State) => Partial<State> | undefined;
  /** Runs once per instance and may execute during render on either thread; create closures only. */
  api: (context: PrimitiveContext<Options, State, Details>) => Api;
  slots: Slots;
}

/** @internal */
export interface PrimitiveInstance<Options, State, Api> {
  readonly api: Api;
  resolve: (options: Options) => State;
  get: () => State;
  options: () => Options;
  setOptions: (options: Options) => void;
  /** Call after commit (in an effect), not during render. */
  syncControlled: () => void;
  subscribe: (listener: () => void) => () => void;
  version: () => number;
}

/** @internal */
export interface Primitive<Options, State, Api, Slots, Details = undefined> {
  readonly definition: PrimitiveDefinition<Options, State, Api, Slots, Details>;
  create: (options: Options) => PrimitiveInstance<Options, State, Api>;
}

type AnySlotState<Options, State> = (state: State, options: Options) => unknown;

function shallowEqual<T extends object>(a: Partial<T>, b: Partial<T>): boolean {
  const aKeys = Object.keys(a);
  if (aKeys.length !== Object.keys(b).length) return false;
  return aKeys.every((key) => key in b && Object.is(Reflect.get(a, key), Reflect.get(b, key)));
}

// Ignore function-to-function identity changes so inline callbacks in options
// do not trigger subscriber notifications on every parent render.
function optionsEqual<T extends object>(a: Partial<T>, b: Partial<T>): boolean {
  const aKeys = Object.keys(a);
  if (aKeys.length !== Object.keys(b).length) return false;

  return aKeys.every((key) => {
    if (!(key in b)) return false;
    const av = Reflect.get(a, key);
    const bv = Reflect.get(b, key);
    if (typeof av === "function" && typeof bv === "function") return true;
    return Object.is(av, bv);
  });
}

/** @internal */
export function definePrimitive<
  Options,
  State extends object,
  Api,
  Slots extends Record<string, AnySlotState<Options, State>>,
  Details = undefined,
>(
  definition: PrimitiveDefinition<Options, State, Api, Slots, Details>,
): Primitive<Options, State, Api, Slots, Details> {
  const { controlled, callbacks, derive } = definition;

  function create(initialOptions: Options): PrimitiveInstance<Options, State, Api> {
    let options = initialOptions;
    let lastOptions = initialOptions;
    let held = definition.state(initialOptions);
    let lastControlled = controlled?.(initialOptions) ?? {};
    let pending: Partial<State> = {};
    let hasPending = false;
    let pendingDropped = false;
    let flushScheduled = false;
    let version = 0;
    const listeners = new Set<() => void>();

    const notify = () => {
      version += 1;
      for (const listener of [...listeners]) listener();
    };

    const resolve = (target: Options): State => {
      const controlledOverlay = controlled?.(target);

      const hasControlled =
        controlledOverlay !== undefined && Object.keys(controlledOverlay).length > 0;

      // Pending belongs to the current options; new options carry the parent's answer to it.
      const withPending = hasPending && target === options;
      if (!hasControlled && !withPending) return held;

      const overlay: Partial<State> = withPending
        ? { ...controlledOverlay, ...pending }
        : (controlledOverlay as Partial<State>);

      const next = { ...held, ...overlay };
      if (!derive || shallowEqual(overlay, lastControlled)) return next;
      // Compute derived state on read so controlled transitions are visible before `syncControlled` commits.
      return { ...next, ...derive({ ...held, ...lastControlled }, next), ...overlay };
    };

    const get = () => resolve(options);

    const write = (patch: Partial<State>): boolean => {
      const changed = Object.keys(patch).some(
        (key) => !Object.is(Reflect.get(held, key), Reflect.get(patch, key)),
      );

      if (!changed) return false;
      held = { ...held, ...patch };
      notify();
      return true;
    };

    const clearPending = (): boolean => {
      if (!hasPending) return false;
      const before = get();
      pending = {};
      hasPending = false;
      const after = get();
      return !shallowEqual(before, after);
    };

    const scheduleFlushPending = () => {
      if (flushScheduled) return;
      flushScheduled = true;

      // Use Promise microtask instead of `queueMicrotask` for dual-thread Lynx runtime compatibility.
      Promise.resolve().then(() => {
        flushScheduled = false;
        if (clearPending()) notify();
      });
    };

    const set = (patch: Partial<State>) => {
      if (!derive) {
        write(patch);
        return;
      }

      const previous = get();
      const next = { ...previous, ...patch };
      write({ ...patch, ...derive(previous, next) });
    };

    const change = <Key extends keyof State>(
      key: Key,
      next: State[Key],
      details?: Details,
    ): boolean => {
      if (Object.is(get()[key], next)) return false;
      const isControlled = controlled ? key in controlled(options) : false;
      const heldBefore = held;
      const pendingBefore = pending;
      const hasPendingBefore = hasPending;

      if (isControlled) {
        pending = { ...pending, [key]: next };
        hasPending = true;
      } else {
        // Store before the callback so a change made inside it wins.
        const patch: Partial<State> = {};
        patch[key] = next;
        set(patch);
      }

      try {
        const callback = callbacks?.[key]?.(options);

        // Omit `details` when undefined to preserve callback argument arity.
        if (details === undefined) callback?.(next);
        else callback?.(next, details);
      } catch (error) {
        // A throwing callback cancels the change, including changes made inside it, so the
        // platform code that never ran after the callback stays in step with the primitive.
        pending = pendingBefore;
        hasPending = hasPendingBefore;

        if (held !== heldBefore) {
          held = heldBefore;
          notify();
        }

        throw error;
      } finally {
        // Schedule after the callback so parent microtasks queued inside it run before pending flushes.
        if (isControlled) scheduleFlushPending();
      }

      return true;
    };

    const syncControlled = () => {
      const pendingChanged = clearPending() || pendingDropped;
      pendingDropped = false;
      const current = controlled?.(options) ?? {};

      const optionsChanged =
        options !== null &&
        typeof options === "object" &&
        lastOptions !== null &&
        typeof lastOptions === "object"
          ? !optionsEqual(options, lastOptions)
          : !Object.is(options, lastOptions);

      lastOptions = options;

      if (shallowEqual(current, lastControlled)) {
        if (pendingChanged || optionsChanged) notify();
        return;
      }

      const previous = { ...held, ...lastControlled };
      lastControlled = current;
      const patch = derive?.(previous, { ...held, ...current });
      const wrote = patch ? write(patch) : false;
      if (!wrote) notify();
    };

    const api = definition.api({ options: () => options, get, set, change });

    return {
      api,
      resolve,
      get,
      options: () => options,
      setOptions: (next) => {
        if (!hasPending) {
          options = next;
          return;
        }

        const before = get();
        options = next;
        pending = {};
        hasPending = false;
        if (!shallowEqual(before, get())) pendingDropped = true;
      },
      syncControlled,
      subscribe: (listener) => {
        listeners.add(listener);

        return () => {
          listeners.delete(listener);
        };
      },
      version: () => version,
    };
  }

  return { definition, create };
}
