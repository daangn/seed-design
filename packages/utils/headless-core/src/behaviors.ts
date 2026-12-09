// 컴포넌트와 무관한 상태 behavior. 플랫폼 중립 코드다.

import type { Behavior } from "./compose";
import type { ChangeCallback, PrimitiveContext } from "./definePrimitive";

/** `checked` → `checked`·`defaultChecked`·`onCheckedChange`. 저장소 전체의 prop 이름 관례다. */
export type ControllableOptions<Key extends string, Value, Details = undefined> = {
  [K in Key]?: Value;
} & { [K in `default${Capitalize<Key>}`]?: Value } & {
  [K in `on${Capitalize<Key>}Change`]?: ChangeCallback<Value, Details>;
};

type ConventionKeys<Key extends string> =
  | Key
  | `default${Capitalize<Key>}`
  | `on${Capitalize<Key>}Change`;

/**
 * 관례 옵션 세 개가 모두 선언된 옵션 타입. 선택 속성은 없어도 대입되므로 key가 있는지 따로 확인한다.
 * 하나라도 없으면 `use`가 컴파일 에러다. 그때는 `OptionAccessors`를 모두 넘긴다.
 */
export type Conventional<Options, Key extends string, Value> = ControllableOptions<
  Key,
  Value,
  any
> &
  ([ConventionKeys<Key>] extends [keyof Options]
    ? unknown
    : { "missing conventional option": Exclude<ConventionKeys<Key>, keyof Options> });

/** `on${Key}Change` 옵션의 두 번째 인자 타입. 인자가 하나뿐이면 `undefined`다. */
export type ChangeDetailsOf<Options, Key extends string> =
  NonNullable<Options[`on${Capitalize<Key>}Change` & keyof Options]> extends (
    ...args: infer Args
  ) => unknown
    ? Args["length"] extends 1
      ? undefined
      : Exclude<Args[1], undefined>
    : undefined;

/**
 * 관례(`x`·`defaultX`·`onXChange`)와 다른 옵션 이름이나 정규화가 필요할 때 넘기는 accessor.
 * 관례를 따르지 않는 옵션 타입이면 셋 모두 넘겨야 한다. 그래야 이름이 어긋나 조용히 uncontrolled가 되지 않는다.
 */
export interface OptionAccessors<Options, Value, Details> {
  /** controlled 값. 같은 옵션에는 같은 참조를 반환해야 한다. */
  value?: (options: NoInfer<Options>) => Value | undefined;
  defaultValue?: (options: NoInfer<Options>) => Value | undefined;
  onChange?: (options: NoInfer<Options>) => ChangeCallback<Value, Details>;
}

const EMPTY = {};

function capitalize(key: string) {
  return key.charAt(0).toUpperCase() + key.slice(1);
}

/** controlled·default·onChange 세 옵션을 상태 key 하나로 묶는다. */
function cell<Key extends string, Options, Value, Details>(
  key: Key,
  fallback: Value,
  accessors: OptionAccessors<Options, Value, Details>,
) {
  const read = (options: Options, name: string) => Reflect.get(options as object, name);
  const defaultKey = `default${capitalize(key)}`;
  const changeKey = `on${capitalize(key)}Change`;
  const value = accessors.value ?? ((options: Options) => read(options, key) as Value | undefined);
  const defaultValue =
    accessors.defaultValue ??
    ((options: Options) => read(options, defaultKey) as Value | undefined);
  const onChange =
    accessors.onChange ??
    ((options: Options) => read(options, changeKey) as ChangeCallback<Value, Details>);
  const slice = (next: Value) => ({ [key]: next }) as Record<Key, Value>;
  const callbacks: { [K in Key]?: (options: Options) => ChangeCallback<Value, Details> } = {};
  Reflect.set(callbacks, key, onChange);
  return {
    name: key,
    state: (options: Options) => slice(value(options) ?? defaultValue(options) ?? fallback),
    controlled: (options: Options): Partial<Record<Key, Value>> => {
      const controlled = value(options);
      return controlled === undefined ? EMPTY : slice(controlled);
    },
    callbacks,
  };
}

type CellContext<Options, Key extends string, Value, Details> = PrimitiveContext<
  Options,
  Record<Key, Value>,
  Details
>;

type CellBehavior<Options, Key extends string, Value, Api, Details> = Behavior<
  Options,
  {},
  Record<Key, Value>,
  Api,
  Details,
  Key
>;

// ---------- value ----------

export interface ValueApi<Value, Details = undefined> {
  get: () => Value;
  /** controlled이면 콜백만 부른다. 현재 값과 같아 바꾸지 않았으면 `false`다. */
  set: (next: Value, details?: Details) => boolean;
}

export interface ValueSpec<Options, Value, Details> extends OptionAccessors<
  Options,
  Value,
  Details
> {
  /** 옵션이 값을 주지 않을 때의 시작값. */
  fallback: Value;
}

/** controlled·uncontrolled 값 하나. */
export function createValue<Key extends string, Options, Value, Details = undefined>(
  key: Key,
  spec: ValueSpec<Options, Value, Details> & Required<OptionAccessors<Options, Value, Details>>,
): CellBehavior<Options, Key, Value, ValueApi<Value, Details>, Details>;
export function createValue<
  Key extends string,
  Value,
  Options extends Conventional<Options, Key, Value>,
>(
  key: Key,
  spec: ValueSpec<Options, Value, ChangeDetailsOf<Options, Key>>,
): CellBehavior<
  Options,
  Key,
  Value,
  ValueApi<Value, ChangeDetailsOf<Options, Key>>,
  ChangeDetailsOf<Options, Key>
>;
export function createValue<Key extends string, Options, Value, Details>(
  key: Key,
  spec: ValueSpec<Options, Value, Details>,
): CellBehavior<Options, Key, Value, ValueApi<Value, Details>, Details> {
  return {
    ...cell(key, spec.fallback, spec),
    api: (context: CellContext<Options, Key, Value, Details>) => ({
      get: () => context.get()[key],
      set: (next, details) => context.change(key, next, details),
    }),
  };
}

// ---------- toggle ----------

export interface ToggleSpec<Options, Details> extends OptionAccessors<Options, boolean, Details> {
  /** `true`이면 사용자 경로(`toggle`)를 막는다. 프로그램 경로(`set`)는 막지 않는다. */
  locked?: (options: NoInfer<Options>) => boolean;
  /** `false`를 반환하면 두 경로 모두 바꾸지 않는다. `dismissGuard`처럼 이유에 따른 거부에 쓴다. */
  guard?: (next: boolean, details: Details | undefined, options: NoInfer<Options>) => boolean;
  /** `toggle()`에 details가 없을 때 쓴다. */
  toggleDetails?: Details;
}

export interface ToggleApi<Details = undefined> extends ValueApi<boolean, Details> {
  toggle: (details?: Details) => boolean;
}

/** boolean 상태. Checkbox·Switch·Collapsible·Popover·Dialog가 쓴다. */
export function createToggle<Key extends string, Options, Details = undefined>(
  key: Key,
  spec: ToggleSpec<Options, Details> & Required<OptionAccessors<Options, boolean, Details>>,
): CellBehavior<Options, Key, boolean, ToggleApi<Details>, Details>;
export function createToggle<
  Key extends string,
  Options extends Conventional<Options, Key, boolean>,
>(
  key: Key,
  spec?: ToggleSpec<Options, ChangeDetailsOf<Options, Key>>,
): CellBehavior<
  Options,
  Key,
  boolean,
  ToggleApi<ChangeDetailsOf<Options, Key>>,
  ChangeDetailsOf<Options, Key>
>;
export function createToggle<Key extends string, Options, Details>(
  key: Key,
  spec: ToggleSpec<Options, Details> = {},
): CellBehavior<Options, Key, boolean, ToggleApi<Details>, Details> {
  return {
    ...cell(key, false, spec),
    api: (context: CellContext<Options, Key, boolean, Details>) => {
      const set = (next: boolean, details?: Details) => {
        if (spec.guard && !spec.guard(next, details, context.options())) return false;
        return context.change(key, next, details);
      };
      return {
        get: () => context.get()[key],
        set,
        toggle: (details = spec.toggleDetails) => {
          if (spec.locked?.(context.options())) return false;
          return set(!context.get()[key], details);
        },
      };
    },
  };
}

// ---------- dismiss policy ----------

/** 닫힘 이유를 담은 details. Popover·Dialog·Select가 같은 이유 이름을 쓴다. */
export interface DismissDetails {
  reason?: string;
}

const OUTSIDE_REASONS: ReadonlyArray<string | undefined> = ["interactOutside", "focusOut"];

/**
 * `createToggle`의 `guard`에 꽂는 순수 정책. 각 accessor가 `false`를 반환하면 그 이유로는 닫지 않는다.
 * 여는 전이와 이유가 없는 닫힘은 막지 않는다.
 */
export function dismissGuard<Options>(policy: {
  /** 바깥 상호작용(`interactOutside`·`focusOut`)으로 닫을지. @default true */
  outside?: (options: Options) => boolean;
  /** `escapeKeyDown`으로 닫을지. @default true */
  escape?: (options: Options) => boolean;
}): (next: boolean, details: DismissDetails | undefined, options: Options) => boolean {
  return (next, details, options) => {
    if (next) return true;
    const reason = details?.reason;
    if (OUTSIDE_REASONS.includes(reason)) return policy.outside?.(options) ?? true;
    if (reason === "escapeKeyDown") return policy.escape?.(options) ?? true;
    return true;
  };
}

// ---------- choice: key 하나 ----------

export interface ChoiceApi<Details = undefined> {
  get: () => string | undefined;
  has: (item: string) => boolean;
  /** 프로그램 경로. 이미 선택돼 있으면 `false`다. */
  select: (item: string, details?: Details) => boolean;
  deselect: (item: string, details?: Details) => boolean;
  /** 사용자 경로. `locked`이면 바꾸지 않는다. */
  toggle: (item: string, details?: Details) => boolean;
}

export interface ChoiceSpec<Options, Details> extends OptionAccessors<
  Options,
  string | undefined,
  Details
> {
  /** 선택된 item을 `toggle`로 해제할 수 있는지. @default false */
  deselectable?: (options: NoInfer<Options>) => boolean;
  locked?: (options: NoInfer<Options>) => boolean;
}

/** 스칼라 선택 하나. 배열로 감싸지 않는다. RadioGroup·Tabs·SegmentedControl이 쓴다. */
export function createChoice<Key extends string, Options, Details = undefined>(
  key: Key,
  spec: ChoiceSpec<Options, Details> &
    Required<OptionAccessors<Options, string | undefined, Details>>,
): CellBehavior<Options, Key, string | undefined, ChoiceApi<Details>, Details>;
export function createChoice<
  Key extends string,
  Options extends Conventional<Options, Key, string>,
>(
  key: Key,
  spec?: ChoiceSpec<Options, ChangeDetailsOf<Options, Key>>,
): CellBehavior<
  Options,
  Key,
  string | undefined,
  ChoiceApi<ChangeDetailsOf<Options, Key>>,
  ChangeDetailsOf<Options, Key>
>;
export function createChoice<Key extends string, Options, Details>(
  key: Key,
  spec: ChoiceSpec<Options, Details> = {},
): CellBehavior<Options, Key, string | undefined, ChoiceApi<Details>, Details> {
  return {
    ...cell<Key, Options, string | undefined, Details>(key, undefined, spec),
    api: (context: CellContext<Options, Key, string | undefined, Details>) => {
      const get = () => context.get()[key];
      const has = (item: string) => get() === item;
      const select = (item: string, details?: Details) => context.change(key, item, details);
      const deselect = (item: string, details?: Details) =>
        has(item) ? context.change(key, undefined, details) : false;
      return {
        get,
        has,
        select,
        deselect,
        toggle: (item, details) => {
          const options = context.options();
          if (spec.locked?.(options)) return false;
          if (!has(item)) return select(item, details);
          return spec.deselectable?.(options) ? deselect(item, details) : false;
        },
      };
    },
  };
}

// ---------- selection: 여러 key ----------

export interface SelectionApi<Details = undefined> {
  /** 선택된 item. single이면 받은 값의 첫 값만 본다. */
  keys: () => string[];
  has: (item: string) => boolean;
  /** 프로그램 경로. 이미 선택돼 있으면 `false`다. */
  select: (item: string, details?: Details) => boolean;
  /** 프로그램 경로. 선택돼 있지 않으면 `false`다. */
  deselect: (item: string, details?: Details) => boolean;
  /** 사용자 경로. `locked`이면 바꾸지 않는다. */
  toggle: (item: string, details?: Details) => boolean;
}

export interface SelectionSpec<Options, Details> extends OptionAccessors<
  Options,
  string[],
  Details
> {
  /** `false`이면 첫 값만 선택된 것으로 본다. @default false */
  multiple?: (options: NoInfer<Options>) => boolean;
  /** 선택된 item을 `toggle`로 해제할 수 있는지. @default true */
  deselectable?: (options: NoInfer<Options>) => boolean;
  locked?: (options: NoInfer<Options>) => boolean;
}

/** 선택된 item. single이면 첫 값만 남긴다. 순수 함수라 slot에서도 쓴다. */
export function selectedKeys(keys: string[], multiple: boolean): string[] {
  return multiple || keys.length <= 1 ? keys : keys.slice(0, 1);
}

/** 배열 선택. `multiple`이 아니면 한 개만 고른다. Accordion·Select가 쓴다. */
export function createSelection<Key extends string, Options, Details = undefined>(
  key: Key,
  spec: SelectionSpec<Options, Details> & Required<OptionAccessors<Options, string[], Details>>,
): CellBehavior<Options, Key, string[], SelectionApi<Details>, Details>;
export function createSelection<
  Key extends string,
  Options extends Conventional<Options, Key, string[]>,
>(
  key: Key,
  spec?: SelectionSpec<Options, ChangeDetailsOf<Options, Key>>,
): CellBehavior<
  Options,
  Key,
  string[],
  SelectionApi<ChangeDetailsOf<Options, Key>>,
  ChangeDetailsOf<Options, Key>
>;
export function createSelection<Key extends string, Options, Details>(
  key: Key,
  spec: SelectionSpec<Options, Details> = {},
): CellBehavior<Options, Key, string[], SelectionApi<Details>, Details> {
  return {
    ...cell<Key, Options, string[], Details>(key, [], spec),
    api: (context: CellContext<Options, Key, string[], Details>) => {
      const multiple = () => spec.multiple?.(context.options()) ?? false;
      const keys = () => selectedKeys(context.get()[key], multiple());
      const has = (item: string) => keys().includes(item);
      const select = (item: string, details?: Details) => {
        if (has(item)) return false;
        return context.change(key, multiple() ? [...context.get()[key], item] : [item], details);
      };
      const deselect = (item: string, details?: Details) => {
        if (!has(item)) return false;
        const next = multiple() ? context.get()[key].filter((value) => value !== item) : [];
        return context.change(key, next, details);
      };
      return {
        keys,
        has,
        select,
        deselect,
        toggle: (item, details) => {
          const options = context.options();
          if (spec.locked?.(options)) return false;
          if (!has(item)) return select(item, details);
          return (spec.deselectable?.(options) ?? true) ? deselect(item, details) : false;
        },
      };
    },
  };
}

// ---------- presence: 닫힘 전환이 끝날 때까지 mount를 유지한다 ----------

export interface PresenceState {
  /** 렌더링하는 동안 `true`다. 닫힘 전환이 끝나 `unmount`할 때까지 유지한다. */
  mounted: boolean;
  /** 열릴 때마다 1씩 는다. 늦게 끝난 측정·전환을 버리는 데 쓴다. */
  openEpoch: number;
}

export interface PresenceApi {
  /** 닫혀 있을 때만 unmount한다. 열려 있으면 `false`다. */
  unmount: () => boolean;
}

/** 앞서 `use`한 boolean 상태 `of`를 따라 mount와 열림 epoch를 정한다. `of` 상태가 없으면 `use`가 컴파일 에러다. */
export function createPresence<Of extends string>(
  of: Of,
): Behavior<unknown, Record<Of, boolean>, PresenceState, PresenceApi, undefined, "presence"> {
  return {
    name: "presence",
    state: (_options, base) => ({ mounted: base[of], openEpoch: 0 }),
    // 열림과 mount를 같은 렌더에 반영한다. controlled 열림이면 store에 쓰기 전에 읽을 때 계산된다.
    derive: (previous, next) =>
      !previous[of] && next[of] ? { mounted: true, openEpoch: previous.openEpoch + 1 } : undefined,
    api: (context) => ({
      unmount: () => {
        if (context.get()[of]) return false;
        const patch: Partial<Record<Of, boolean> & PresenceState> = {};
        patch.mounted = false;
        context.set(patch);
        return true;
      },
    }),
  };
}
