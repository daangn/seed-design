import {
  cell,
  type CellBehavior,
  type CellContext,
  type ChangeDetailsOf,
  type Conventional,
  type OptionAccessors,
} from "./cell";
import type { ValueApi } from "./value";

/** @internal */
export interface ToggleSpec<Options, Details> extends OptionAccessors<Options, boolean, Details> {
  locked?: (options: NoInfer<Options>) => boolean;
  guard?: (next: boolean, details: Details | undefined, options: NoInfer<Options>) => boolean;
  toggleDetails?: Details;
}

/** @internal */
export interface ToggleApi<Details = undefined> extends ValueApi<boolean, Details> {
  toggle: (details?: Details) => boolean;
}

/** @internal */
export function createToggle<Key extends string, Options, Details = undefined>(
  key: Key,
  spec: ToggleSpec<Options, Details> & Required<OptionAccessors<Options, boolean, Details>>,
): CellBehavior<Options, Key, boolean, ToggleApi<Details>, Details>;

/** @internal */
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

/** @internal */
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
