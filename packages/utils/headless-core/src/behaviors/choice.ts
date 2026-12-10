import {
  cell,
  type CellBehavior,
  type CellContext,
  type ChangeDetailsOf,
  type Conventional,
  type OptionAccessors,
} from "./cell";

/** @internal */
export interface ChoiceApi<Details = undefined> {
  get: () => string | undefined;
  has: (item: string) => boolean;
  select: (item: string, details?: Details) => boolean;
  deselect: (item: string, details?: Details) => boolean;
  toggle: (item: string, details?: Details) => boolean;
}

/** @internal */
export interface ChoiceSpec<Options, Details> extends OptionAccessors<
  Options,
  string | undefined,
  Details
> {
  deselectable?: (options: NoInfer<Options>) => boolean;
  locked?: (options: NoInfer<Options>) => boolean;
}

/** @internal */
export function createChoice<Key extends string, Options, Details = undefined>(
  key: Key,
  spec: ChoiceSpec<Options, Details> &
    Required<OptionAccessors<Options, string | undefined, Details>>,
): CellBehavior<Options, Key, string | undefined, ChoiceApi<Details>, Details>;

/** @internal */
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

/** @internal */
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
