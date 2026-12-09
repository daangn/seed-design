// 플랫폼 중립 코드다. React·Lynx·DOM API와 `Object.hasOwn` 같은 일부 Lynx 런타임 미지원 API를 쓰지 않는다.

export type ChangeCallback<Value, Details = undefined> =
  | ((value: Value, details?: Details) => void)
  | undefined;

export interface PrimitiveContext<Options, State, Details = undefined> {
  /** 어댑터가 마지막으로 넘긴 옵션. */
  options: () => Options;
  /** controlled 값과 pending overlay를 덮은 현재 상태. */
  get: () => State;
  /** 내부 상태를 쓴다. 바뀐 key가 없으면 알리지 않는다. */
  set: (patch: Partial<State>) => void;
  /**
   * 사용자 동작으로 `key`를 `next`로 바꾸려는 요청이다. 현재 값과 같으면 아무것도 하지 않고 `false`를 반환한다.
   * 변경 콜백을 `details`와 함께 부른 뒤, `key`가 controlled가 아닐 때만 내부 상태에 쓴다.
   * controlled인 경우 같은 tick의 후속 호출이 최신 값을 읽도록 pending overlay에 기록한다.
   */
  change: <Key extends keyof State>(key: Key, next: State[Key], details?: Details) => boolean;
}

export interface PrimitiveDefinition<Options, State, Api, Slots, Details = undefined> {
  name: string;
  /** 첫 옵션으로 만드는 시작 상태. `default*` 옵션은 여기서만 읽는다. */
  state: (options: Options) => State;
  /** controlled 옵션 → 상태. 반환한 key는 내부 상태보다 우선하며, store에 쓰지 않고 읽을 때 덮는다. */
  controlled?: (options: Options) => Partial<State>;
  /** `change`가 부를 key별 변경 콜백. */
  callbacks?: {
    [Key in keyof State]?: (options: Options) => ChangeCallback<State[Key], Details>;
  };
  /**
   * 상태 전이에 따라 함께 정해지는 내부 상태. 내부 쓰기와 controlled 값의 전이 모두에서 실행된다.
   * controlled 전이는 렌더 중 읽을 때 순수하게 계산하고, store에는 어댑터의 effect에서 `syncControlled`로 반영한다.
   * `shallowEqual` 비교가 안정적이도록 같은 입력에는 같은 값(원시값 또는 안정 참조)을 반환해야 한다.
   */
  derive?: (previous: State, next: State) => Partial<State> | undefined;
  /** 인스턴스당 한 번 실행된다. 두 스레드의 렌더 중에 실행될 수 있으므로 클로저만 만든다. */
  api: (context: PrimitiveContext<Options, State, Details>) => Api;
  /** slot별 의미 상태. 플랫폼 속성(ARIA, `accessibility-*`)은 각 어댑터가 이 값으로 만든다. */
  slots: Slots;
}

export interface PrimitiveInstance<Options, State, Api> {
  readonly api: Api;
  /** 순수 함수. 내부 상태에 `controlled(options)`, pending overlay, 아직 반영하지 않은 controlled 전이의 `derive`를 덮는다. */
  resolve: (options: Options) => State;
  /** `resolve(options())`. */
  get: () => State;
  options: () => Options;
  /** 알리지 않는다. 핸들러가 최신 옵션을 읽게 한다. */
  setOptions: (options: Options) => void;
  /**
   * pending overlay를 정리하고, controlled 값이 마지막 확인 이후 바뀌었으면 `derive`를 실행해 내부 상태에 반영한다.
   * 렌더 중이 아니라 commit 뒤(effect)에서 호출한다.
   */
  syncControlled: () => void;
  subscribe: (listener: () => void) => () => void;
  /** 내부 상태가 바뀔 때마다 1씩 는다. */
  version: () => number;
}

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
    let held = definition.state(initialOptions);
    let lastControlled = controlled?.(initialOptions) ?? {};
    let pending: Partial<State> = {};
    let hasPending = false;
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
      if (!hasControlled && !hasPending) return held;
      const overlay: Partial<State> = hasPending
        ? { ...controlledOverlay, ...pending }
        : (controlledOverlay as Partial<State>);
      const next = { ...held, ...overlay };
      if (!derive || shallowEqual(overlay, lastControlled)) return next;
      // controlled 전이를 store에 쓰기 전에도 같은 렌더에서 파생 상태가 맞도록 읽을 때 계산한다.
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
      // Lynx 두 스레드 호환성을 위해 queueMicrotask 대신 Promise microtask를 사용한다.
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
      if (isControlled) {
        pending = { ...pending, [key]: next };
        hasPending = true;
      }
      try {
        const callback = callbacks?.[key]?.(options);
        // 기존 콜백 호출 인자 수를 유지한다. details가 없으면 넘기지 않는다.
        if (details === undefined) callback?.(next);
        else callback?.(next, details);
      } finally {
        // 콜백 안에서 예약된 부모 상태 갱신 microtask 뒤에 정리되도록 콜백 이후에 예약한다.
        if (isControlled) scheduleFlushPending();
      }
      if (!isControlled) {
        const patch: Partial<State> = {};
        patch[key] = next;
        set(patch);
      }
      return true;
    };

    const syncControlled = () => {
      const pendingChanged = clearPending();
      const current = controlled?.(options) ?? {};
      if (shallowEqual(current, lastControlled)) {
        if (pendingChanged) notify();
        return;
      }
      const previous = { ...held, ...lastControlled };
      lastControlled = current;
      const patch = derive?.(previous, { ...held, ...current });
      const wrote = patch ? write(patch) : false;
      if (!wrote && pendingChanged) notify();
    };

    const api = definition.api({ options: () => options, get, set, change });

    return {
      api,
      resolve,
      get,
      options: () => options,
      setOptions: (next) => {
        options = next;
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
