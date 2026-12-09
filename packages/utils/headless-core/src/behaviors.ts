import type { Behavior } from "./compose";
import type { ChangeCallback, PrimitiveContext } from "./definePrimitive";

export type ControllableOptions<Key extends string, Value, Details = undefined> = {
  [K in Key]?: Value;
} & { [K in `default${Capitalize<Key>}`]?: Value } & {
  [K in `on${Capitalize<Key>}Change`]?: ChangeCallback<Value, Details>;
};

type ConventionKeys<Key extends string> =
  | Key
  | `default${Capitalize<Key>}`
  | `on${Capitalize<Key>}Change`;

/** Checks key presence explicitly because optional properties are assignable even when omitted. */
export type Conventional<Options, Key extends string, Value> = ControllableOptions<
  Key,
  Value,
  any
> &
  ([ConventionKeys<Key>] extends [keyof Options]
    ? unknown
    : { "missing conventional option": Exclude<ConventionKeys<Key>, keyof Options> });

export type ChangeDetailsOf<Options, Key extends string> =
  NonNullable<Options[`on${Capitalize<Key>}Change` & keyof Options]> extends (
    ...args: infer Args
  ) => unknown
    ? Args["length"] extends 1
      ? undefined
      : Exclude<Args[1], undefined>
    : undefined;

export interface OptionAccessors<Options, Value, Details> {
  /** Must return the same reference for the same options object. */
  value?: (options: NoInfer<Options>) => Value | undefined;
  defaultValue?: (options: NoInfer<Options>) => Value | undefined;
  onChange?: (options: NoInfer<Options>) => ChangeCallback<Value, Details>;
}

const EMPTY = {};

function capitalize(key: string) {
  return key.charAt(0).toUpperCase() + key.slice(1);
}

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

export interface ValueApi<Value, Details = undefined> {
  get: () => Value;
  set: (next: Value, details?: Details) => boolean;
}

export interface ValueSpec<Options, Value, Details> extends OptionAccessors<
  Options,
  Value,
  Details
> {
  fallback: Value;
}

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

export interface ToggleSpec<Options, Details> extends OptionAccessors<Options, boolean, Details> {
  locked?: (options: NoInfer<Options>) => boolean;
  guard?: (next: boolean, details: Details | undefined, options: NoInfer<Options>) => boolean;
  toggleDetails?: Details;
}

export interface ToggleApi<Details = undefined> extends ValueApi<boolean, Details> {
  toggle: (details?: Details) => boolean;
}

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

export interface DismissDetails {
  reason?: string;
}

const OUTSIDE_REASONS: ReadonlyArray<string | undefined> = ["interactOutside", "focusOut"];

export function dismissGuard<Options>(policy: {
  outside?: (options: Options) => boolean;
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

export interface ChoiceApi<Details = undefined> {
  get: () => string | undefined;
  has: (item: string) => boolean;
  select: (item: string, details?: Details) => boolean;
  deselect: (item: string, details?: Details) => boolean;
  toggle: (item: string, details?: Details) => boolean;
}

export interface ChoiceSpec<Options, Details> extends OptionAccessors<
  Options,
  string | undefined,
  Details
> {
  deselectable?: (options: NoInfer<Options>) => boolean;
  locked?: (options: NoInfer<Options>) => boolean;
}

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

export interface SelectionApi<Details = undefined> {
  keys: () => string[];
  has: (item: string) => boolean;
  select: (item: string, details?: Details) => boolean;
  deselect: (item: string, details?: Details) => boolean;
  toggle: (item: string, details?: Details) => boolean;
}

export interface SelectionSpec<Options, Details> extends OptionAccessors<
  Options,
  string[],
  Details
> {
  multiple?: (options: NoInfer<Options>) => boolean;
  deselectable?: (options: NoInfer<Options>) => boolean;
  locked?: (options: NoInfer<Options>) => boolean;
}

export function selectedKeys(keys: string[], multiple: boolean): string[] {
  return multiple || keys.length <= 1 ? keys : keys.slice(0, 1);
}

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

export interface PresenceState {
  mounted: boolean;
  openEpoch: number;
}

export interface PresenceApi {
  unmount: () => boolean;
}

export function createPresence<Of extends string>(
  of: Of,
): Behavior<unknown, Record<Of, boolean>, PresenceState, PresenceApi, undefined, "presence"> {
  return {
    name: "presence",
    state: (_options, base) => ({ mounted: base[of], openEpoch: 0 }),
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
