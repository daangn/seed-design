import {
  cell,
  type CellBehavior,
  type CellContext,
  type ChangeDetailsOf,
  type Conventional,
  type OptionAccessors,
} from "./cell";

/** @internal */
export interface ValueApi<Value, Details = undefined> {
  get: () => Value;
  set: (next: Value, details?: Details) => boolean;
}

/** @internal */
export interface ValueSpec<Options, Value, Details> extends OptionAccessors<
  Options,
  Value,
  Details
> {
  fallback: Value;
}

/** @internal */
export function createValue<Key extends string, Options, Value, Details = undefined>(
  key: Key,
  spec: ValueSpec<Options, Value, Details> & Required<OptionAccessors<Options, Value, Details>>,
): CellBehavior<Options, Key, Value, ValueApi<Value, Details>, Details>;

/** @internal */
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

/** @internal */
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
