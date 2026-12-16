import {
  cell,
  type CellBehavior,
  type CellContext,
  type ChangeDetailsOf,
  type Conventional,
  type OptionAccessors,
} from "./cell";

/** @internal */
export interface SelectionApi<Details = undefined> {
  keys: () => string[];
  has: (item: string) => boolean;
  select: (item: string, details?: Details) => boolean;
  deselect: (item: string, details?: Details) => boolean;
  toggle: (item: string, details?: Details) => boolean;
}

/** @internal */
export interface SelectionSpec<Options, Details> extends OptionAccessors<
  Options,
  string[],
  Details
> {
  multiple?: (options: NoInfer<Options>) => boolean;
  deselectable?: (options: NoInfer<Options>) => boolean;
  locked?: (options: NoInfer<Options>) => boolean;
}

/** @internal */
export function selectedKeys(keys: string[], multiple: boolean): string[] {
  return multiple || keys.length <= 1 ? keys : keys.slice(0, 1);
}

/** @internal */
export function createSelection<Key extends string, Options, Details = undefined>(
  key: Key,
  spec: SelectionSpec<Options, Details> & Required<OptionAccessors<Options, string[], Details>>,
): CellBehavior<Options, Key, string[], SelectionApi<Details>, Details>;

/** @internal */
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

/** @internal */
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
