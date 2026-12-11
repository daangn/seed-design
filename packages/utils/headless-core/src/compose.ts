import {
  definePrimitive,
  type ChangeCallback,
  type Primitive,
  type PrimitiveContext,
} from "./definePrimitive";

/** @internal */
export type SlotFn<Options, State> = (state: State, options: Options, key: string) => object;

/** @internal */
export interface Behavior<
  Options,
  Requires extends object,
  Slice extends object,
  Api,
  Details = undefined,
  Name extends string = string,
> {
  name: Name;
  state: (options: Options, base: Requires) => Slice;
  controlled?: (options: Options) => Partial<Slice>;
  callbacks?: { [Key in keyof Slice]?: (options: Options) => ChangeCallback<Slice[Key], Details> };
  derive?: (previous: Requires & Slice, next: Requires & Slice) => Partial<Slice> | undefined;
  api: (context: PrimitiveContext<Options, Requires & Slice, Details>) => Api;
}

/** @internal */
export interface ComposedContext<Options, State, DetailsMap> extends Omit<
  PrimitiveContext<Options, State>,
  "change"
> {
  change: <Key extends keyof State>(
    key: Key,
    next: State[Key],
    details?: Key extends keyof DetailsMap ? DetailsMap[Key] : undefined,
  ) => boolean;
}

/** @internal */
export type DetailsOf<DetailsMap> = [Exclude<DetailsMap[keyof DetailsMap], undefined>] extends [
  never,
]
  ? undefined
  : Exclude<DetailsMap[keyof DetailsMap], undefined>;

type Duplicate<State, Uses, Slice, Name> =
  | Extract<keyof Slice, keyof State>
  | Extract<Name, keyof Uses | "base">;

type UniqueKeys<State, Uses, Slice, Name> = [Duplicate<State, Uses, Slice, Name>] extends [never]
  ? unknown
  : { "duplicate state key or behavior name": Duplicate<State, Uses, Slice, Name> };

/** @internal */
export interface ComposedPrimitive<
  Options,
  State extends object,
  Uses,
  Api,
  Slots,
  DetailsMap,
> extends Primitive<Options, State, Api, Slots, DetailsOf<DetailsMap>> {
  extend: <ExtraOptions = {}>(
    name?: string,
  ) => PrimitiveBuilder<Options & ExtraOptions, State, Uses, DetailsMap, Api, Slots>;
}

type Override<Base, Extra> = Omit<Base, keyof Extra> & Extra;

/** @internal */
export interface PrimitiveBuilder<
  Options,
  State extends object,
  Uses,
  DetailsMap,
  BaseApi = {},
  BaseSlots = {},
> {
  use: <Name extends string, Slice extends object, Api, Details>(
    behavior: Behavior<Options, State, Slice, Api, Details, Name> &
      UniqueKeys<State, Uses, Slice, Name>,
  ) => PrimitiveBuilder<
    Options,
    State & Slice,
    Uses & Record<Name, Api>,
    DetailsMap & { [Key in keyof Slice]: Details },
    BaseApi,
    BaseSlots
  >;
  // Omit type parameter defaults so TypeScript infers slot function parameters contextually.
  define: <Api, Slots extends Record<string, SlotFn<Options, State>>>(definition: {
    api?: (
      uses: Uses & { base: BaseApi },
      context: ComposedContext<Options, State, DetailsMap>,
    ) => Api extends (...args: never[]) => unknown ? never : Api;
    slots?: Slots;
  }) => ComposedPrimitive<
    Options,
    State,
    Uses,
    Override<BaseApi, Api>,
    Override<BaseSlots, string extends keyof Slots ? {} : Slots>,
    DetailsMap
  >;
}

type AnyBehavior = Behavior<any, any, any, any, any, string>;
type Finish = (uses: Record<string, unknown>, context: PrimitiveContext<any, any, any>) => object;

interface Blueprint {
  name: string;
  behaviors: AnyBehavior[];
  finishes: Finish[];
  slots: object;
}

const EMPTY = {};

function build(blueprint: Blueprint): ComposedPrimitive<any, any, any, any, any, any> {
  const { behaviors, finishes } = blueprint;
  const derives = behaviors.filter((behavior) => behavior.derive);

  const primitive = definePrimitive<any, any, any, any, any>({
    name: blueprint.name,
    state: (options) => {
      let state = {};
      for (const behavior of behaviors) state = { ...state, ...behavior.state(options, state) };
      return state;
    },
    controlled: (options) => {
      let overlay: object | undefined;

      for (const behavior of behaviors) {
        const part = behavior.controlled?.(options);
        if (part && Object.keys(part).length > 0) overlay = { ...overlay, ...part };
      }

      return overlay ?? EMPTY;
    },
    callbacks: Object.assign({}, ...behaviors.map((behavior) => behavior.callbacks)),
    derive:
      derives.length === 0
        ? undefined
        : (previous, next) => {
            let patch: object | undefined;

            for (const behavior of derives) {
              // Forward accumulated patches so later behaviors observe earlier derived state.
              const part = behavior.derive?.(previous, patch ? { ...next, ...patch } : next);
              if (part) patch = { ...patch, ...part };
            }

            return patch;
          },
    api: (context) => {
      const uses: Record<string, unknown> = {};
      for (const behavior of behaviors) uses[behavior.name] = behavior.api(context);
      let api = {};

      for (const finish of finishes) {
        api = { ...api, ...finish({ ...uses, base: api }, context) };
      }

      return api;
    },
    slots: blueprint.slots,
  });

  return Object.assign(primitive, {
    extend: (name = blueprint.name) => builder({ ...blueprint, name }),
  });
}

function builder(blueprint: Blueprint): PrimitiveBuilder<any, any, any, any, any, any> {
  return {
    use: (behavior) => builder({ ...blueprint, behaviors: [...blueprint.behaviors, behavior] }),
    define: ({ api, slots }) =>
      build({
        ...blueprint,
        finishes: api ? [...blueprint.finishes, api as Finish] : blueprint.finishes,
        slots: { ...blueprint.slots, ...slots },
      }),
  };
}

/**
 * Starts a primitive builder.
 *
 * Wrap a module-level definition in an IIFE, `(() => primitive(...).use(...).define(...))()`, and
 * put a `#__PURE__` annotation in front of the IIFE. SWC applies an annotation in front of a call
 * chain to the inner `.use()` call only, so an unwrapped chain keeps every primitive in the bundle
 * of any consumer of the package root.
 * @internal
 */
export function primitive<Options>(name: string): PrimitiveBuilder<Options, {}, {}, {}> {
  return builder({ name, behaviors: [], finishes: [], slots: {} });
}
