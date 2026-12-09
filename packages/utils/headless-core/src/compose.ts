// `primitive(name).use(behavior).define({ api, slots })`는 behavior를 기존 `definePrimitive` 정의 하나로 컴파일한다.
// 플랫폼 중립 코드다. React·Lynx·DOM API와 `Object.hasOwn` 같은 일부 Lynx 런타임 미지원 API를 쓰지 않는다.

import {
  definePrimitive,
  type ChangeCallback,
  type Primitive,
  type PrimitiveContext,
} from "./definePrimitive";

/** keyed slot(item·thumb 등)은 `key`로 item을 받는다. key가 없는 slot은 무시한다. */
export type SlotFn<Options, State> = (state: State, options: Options, key: string) => object;

/**
 * 상태 조각 하나와 그 전이 규칙. 플랫폼 이벤트·타이머·측정을 모른다.
 * `Requires`는 앞서 `use`한 behavior가 만든 상태 중 이 behavior가 읽는 부분이다.
 */
export interface Behavior<
  Options,
  Requires extends object,
  Slice extends object,
  Api,
  Details = undefined,
  Name extends string = string,
> {
  /** `define`의 `api`가 이 behavior의 api를 찾는 이름. */
  name: Name;
  state: (options: Options, base: Requires) => Slice;
  controlled?: (options: Options) => Partial<Slice>;
  callbacks?: { [Key in keyof Slice]?: (options: Options) => ChangeCallback<Slice[Key], Details> };
  derive?: (previous: Requires & Slice, next: Requires & Slice) => Partial<Slice> | undefined;
  api: (context: PrimitiveContext<Options, Requires & Slice, Details>) => Api;
}

/** `PrimitiveContext`와 같지만 `change`의 details를 상태 key별로 타이핑한다. */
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

/** 커널에 넘기는 details. key별 details 중 `undefined`가 아닌 것의 합이다. */
export type DetailsOf<DetailsMap> = [Exclude<DetailsMap[keyof DetailsMap], undefined>] extends [
  never,
]
  ? undefined
  : Exclude<DetailsMap[keyof DetailsMap], undefined>;

type Duplicate<State, Uses, Slice, Name> =
  | Extract<keyof Slice, keyof State>
  | Extract<Name, keyof Uses | "base">;

/** 같은 상태 key나 behavior 이름을 두 번 쓰면 `use` 인자가 이 타입과 맞지 않아 컴파일 에러가 난다. */
type UniqueKeys<State, Uses, Slice, Name> = [Duplicate<State, Uses, Slice, Name>] extends [never]
  ? unknown
  : { "duplicate state key or behavior name": Duplicate<State, Uses, Slice, Name> };

export interface ComposedPrimitive<
  Options,
  State extends object,
  Uses,
  Api,
  Slots,
  DetailsMap,
> extends Primitive<Options, State, Api, Slots, DetailsOf<DetailsMap>> {
  /** 같은 store에 behavior·api·slot을 덧붙인 새 primitive를 만든다. 플랫폼 전용 상태에 쓴다. */
  extend: <ExtraOptions = {}>(
    name?: string,
  ) => PrimitiveBuilder<Options & ExtraOptions, State, Uses, DetailsMap, Api, Slots>;
}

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
  // 타입 인자 기본값을 두면 slot 함수의 인자를 문맥으로 추론하지 못한다. 생략한 api·slots는 반환 타입에서 지운다.
  define: <Api, Slots extends Record<string, SlotFn<Options, State>>>(definition: {
    /** behavior api를 공개 api로 묶는다. `extend` 뒤에는 `uses.base`가 기본 primitive의 api다. */
    api?: (
      uses: Uses & { base: BaseApi },
      context: ComposedContext<Options, State, DetailsMap>,
    ) => Api;
    slots?: Slots;
  }) => ComposedPrimitive<
    Options,
    State,
    Uses,
    BaseApi & Api,
    BaseSlots & (string extends keyof Slots ? {} : Slots),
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
              // 앞 behavior가 정한 값을 뒤 behavior가 본다.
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
        uses["base"] = api;
        api = { ...api, ...finish(uses, context) };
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

export function primitive<Options>(name: string): PrimitiveBuilder<Options, {}, {}, {}> {
  return builder({ name, behaviors: [], finishes: [], slots: {} });
}
