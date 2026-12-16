import type { Behavior } from "../compose";
import type { ChangeCallback, PrimitiveContext } from "../definePrimitive";

/** @internal */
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
 * Checks key presence explicitly because optional properties are assignable even when omitted.
 * @internal
 */
export type Conventional<Options, Key extends string, Value> = ControllableOptions<
  Key,
  Value,
  any
> &
  ([ConventionKeys<Key>] extends [keyof Options]
    ? unknown
    : { "missing conventional option": Exclude<ConventionKeys<Key>, keyof Options> });

/** @internal */
export type ChangeDetailsOf<Options, Key extends string> =
  NonNullable<Options[`on${Capitalize<Key>}Change` & keyof Options]> extends (
    ...args: infer Args
  ) => unknown
    ? Args["length"] extends 1
      ? undefined
      : Exclude<Args[1], undefined>
    : undefined;

/** @internal */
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

/** @internal */
export function cell<Key extends string, Options, Value, Details>(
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
    state: (options: Options) => {
      const controlled = value(options);
      if (controlled !== undefined) return slice(controlled);
      const initial = defaultValue(options);
      return slice(initial !== undefined ? initial : fallback);
    },
    controlled: (options: Options): Partial<Record<Key, Value>> => {
      const controlled = value(options);
      return controlled === undefined ? EMPTY : slice(controlled);
    },
    callbacks,
  };
}

/** @internal */
export type CellContext<Options, Key extends string, Value, Details> = PrimitiveContext<
  Options,
  Record<Key, Value>,
  Details
>;

/** @internal */
export type CellBehavior<Options, Key extends string, Value, Api, Details> = Behavior<
  Options,
  {},
  Record<Key, Value>,
  Api,
  Details,
  Key
>;
