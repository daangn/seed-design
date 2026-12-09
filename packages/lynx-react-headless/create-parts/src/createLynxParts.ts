// headless-core의 Lynx 어댑터. 컴포넌트를 만들지 않고 파트 훅만 반환한다.
// intrinsic 요소는 각 컴포넌트 파일이 리터럴 JSX로 렌더링한다(`packages/lynx-react/AGENTS.md`「런타임 불변식」).

import { useEffect, useRef, useState } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { usePressTap, type UsePressTapReturn } from "@seed-design/lynx-react-use-press-tap";
import type { Primitive, PrimitiveInstance } from "@seed-design/headless-core";

type ViewProps = IntrinsicElements["view"];
type TapEvent = Parameters<NonNullable<ViewProps["bindtap"]>>[0];
type TouchHandler = NonNullable<ViewProps["bindtouchstart"]>;
type PressProps = Omit<UsePressTapReturn, "pressed">;
type SlotStateOf<Slots, Slot extends keyof Slots> = Slots[Slot] extends (
  ...args: never[]
) => infer SlotState
  ? SlotState
  : never;

export interface LynxPartBinding<SlotState, Api> {
  /**
   * slot을 `usePressTap`에 연결한다. `disabled`가 true이면 press·tap·`main-thread:bindtap`이 store에 닿기 전에 막힌다.
   */
  press?: {
    onPress: (context: { api: Api; event: TapEvent }) => void;
    disabled?: (state: SlotState) => boolean;
    /** 사용자 `bindtap`과 `onPress`의 실행 순서. @default "user-first" */
    order?: "user-first" | "primitive-first";
    /** `false`이면 눌림 표시가 없는 slot이 touch마다 다시 렌더링되지 않는다. @default true */
    trackPressed?: boolean;
  };
  /** slot 의미 상태 → native 기본 속성. 사용자가 같은 key에 값을 넘기면 사용자 값이 이긴다. */
  native?: (state: SlotState) => Partial<ViewProps>;
}

export type LynxPartBindings<Slots, Api> = {
  [Slot in keyof Slots]?: LynxPartBinding<SlotStateOf<Slots, Slot>, Api>;
};

export interface LynxRoot<Options, State, Api> {
  instance: PrimitiveInstance<Options, State, Api>;
  api: Api;
  options: Options;
  /** controlled 값을 덮은 이번 렌더의 상태. */
  state: State;
}

export interface LynxPart<SlotState, Props> {
  state: SlotState & { pressed: boolean };
  /** 리터럴 JSX 요소에 펼친다. 입력이 같으면 이전 참조를 돌려준다. */
  props: Props;
}

/** `usePart`가 읽는 root 값. Provider 값에서 다시 만들 수 있게 인스턴스를 요구하지 않는다. */
export type LynxPartRoot<Options, State, Api> = Pick<
  LynxRoot<Options, State, Api>,
  "api" | "options" | "state"
>;

type PartProps<Binding> = Binding extends { press: object } ? ViewProps & PressProps : ViewProps;

function compose(user: TouchHandler | undefined, own: TouchHandler): TouchHandler {
  if (!user) return own;
  return (event) => {
    user(event);
    own(event);
  };
}

// slot 상태처럼 아직 풀리지 않은 제네릭 객체 타입도 받는다.
function shallowEqual<T>(left: T, right: T): boolean {
  const a = left as object;
  const b = right as object;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => key in b && Object.is(Reflect.get(a, key), Reflect.get(b, key)))
  );
}

function useShallowStable<T extends object>(value: T): T {
  const ref = useRef(value);
  if (shallowEqual(ref.current, value)) return ref.current;
  ref.current = value;
  return value;
}

export function createLynxParts<
  Options,
  State extends object,
  Api,
  Slots extends Record<string, (state: State, options: Options, key: string) => object>,
  Bindings extends LynxPartBindings<Slots, Api>,
  Details,
>(primitive: Primitive<Options, State, Api, Slots, Details>, bindings: Bindings) {
  type Instance = PrimitiveInstance<Options, State, Api>;
  const instances = new WeakMap<object, Instance>();

  /**
   * 공개 훅 결과(인스턴스를 담지 않는 공개 타입)에서 인스턴스를 다시 찾을 수 있게 결과마다 같은 참조 `key`에 연결한다.
   * 결과를 펼쳐 새 Provider 값을 만들어도 같은 `key`를 담고 있으면 같은 인스턴스를 찾는다.
   */
  function attachInstance(key: object, instance: Instance) {
    instances.set(key, instance);
  }

  /** `attachInstance`로 연결한 인스턴스. 사용자가 직접 만든 Provider 값이면 `undefined`다. */
  function getInstance(key: object): Instance | undefined {
    return instances.get(key);
  }

  /**
   * 인스턴스를 만들고 store를 구독한다. controlled 값은 store에 쓰지 않고 읽을 때 덮는다.
   * 렌더 중에는 store를 바꾸지 않는다. controlled 전이에 따른 파생 상태는 effect에서 반영한다.
   */
  function useRoot(
    options: Options,
    {
      subscribe = true,
    }: {
      /** `false`이면 store가 바뀌어도 root를 다시 렌더링하지 않는다. 하위 요소가 `useSelector`로 필요한 값만 구독한다. */
      subscribe?: boolean;
    } = {},
  ): LynxRoot<Options, State, Api> {
    // 두 스레드에서 실행된다. 생성은 클로저만 만드는 순수 작업이다.
    const [instance] = useState(() => primitive.create(options));
    // 핸들러가 최신 옵션을 읽도록 갱신한다. 알리지 않으며 store 상태가 아니다.
    instance.setOptions(options);
    const [, setVersion] = useState(instance.version);

    useEffect(() => {
      if (!subscribe) return;
      const update = () => setVersion(instance.version());
      const unsubscribe = instance.subscribe(update);
      // 렌더와 구독 사이의 변경을 따라잡는다. 값이 같으면 렌더하지 않는다.
      update();
      return unsubscribe;
    }, [instance, subscribe]);

    useEffect(() => {
      instance.syncControlled();
    });

    return { instance, api: instance.api, options, state: instance.resolve(options) };
  }

  /**
   * store에서 고른 값만 구독한다. 고른 값이 `isEqual`(기본 `Object.is`)로 바뀔 때만 다시 렌더링한다. keyed item이 자기 상태만 구독할 때 쓴다.
   * 인스턴스가 없으면 구독하지 않고 `undefined`를 반환한다.
   */
  function useSelector<Selected>(
    instance: Instance | undefined,
    selector: (state: State, options: Options) => Selected,
    isEqual: (a: Selected, b: Selected) => boolean = Object.is,
  ): Selected | undefined {
    const selected = instance ? selector(instance.get(), instance.options()) : undefined;
    const [, rerender] = useState(0);
    const latest = useRef({ selector, isEqual, selected });

    useEffect(() => {
      latest.current = { selector, isEqual, selected };
    });

    useEffect(() => {
      if (!instance) return;
      const check = () => {
        const { selector: current, isEqual: equal, selected: rendered } = latest.current;
        if (!equal(current(instance.get(), instance.options()), rendered as Selected)) {
          rerender((count) => count + 1);
        }
      };
      const unsubscribe = instance.subscribe(check);
      // 렌더와 구독 사이의 변경을 따라잡는다.
      check();
      return unsubscribe;
    }, [instance]);

    return selected;
  }

  /**
   * keyed slot(item 등)의 상태만 구독한다. slot 상태가 얕게 같으면 다시 렌더링하지 않으므로 다른 key의 변경은 이
   * item에 닿지 않는다. Root는 `useRoot(options, { subscribe: false })`로 둔다. 인스턴스가 없으면 `undefined`다.
   */
  function useSlotState<Slot extends keyof Slots & string>(
    slot: Slot,
    instance: Instance | undefined,
    key: string,
  ): SlotStateOf<Slots, Slot> | undefined {
    return useSelector(
      instance,
      (state, options) =>
        primitive.definition.slots[slot](state, options, key) as SlotStateOf<Slots, Slot>,
      shallowEqual,
    );
  }

  /** slot의 native props를 만든다. press 바인딩 여부와 관계없이 같은 훅을 같은 순서로 호출한다. */
  function usePart<Slot extends keyof Slots & keyof Bindings & string>(
    slot: Slot,
    root: LynxPartRoot<Options, State, Api>,
    props: ViewProps,
  ): LynxPart<SlotStateOf<Slots, Slot>, PartProps<Bindings[Slot]>> {
    const binding: LynxPartBinding<SlotStateOf<Slots, Slot>, Api> = bindings[slot] ?? {};
    const press = binding.press;
    const state = primitive.definition.slots[slot](root.state, root.options, "") as SlotStateOf<
      Slots,
      Slot
    >;
    const disabled = !press || (press.disabled?.(state) ?? false);
    const {
      bindtap,
      bindtouchstart,
      bindtouchend,
      bindtouchcancel,
      "main-thread:bindtap": mainThreadOnTap,
      "main-thread:bindtouchstart": mainThreadOnTouchStart,
      "main-thread:bindtouchend": mainThreadOnTouchEnd,
      "main-thread:bindtouchcancel": mainThreadOnTouchCancel,
      ...rest
    } = props;

    const primitiveFirst = press?.order === "primitive-first";
    const { pressed, ...pressHandlers } = usePressTap({
      disabled,
      trackPressed: press?.trackPressed ?? true,
      onTap: (event: TapEvent) => {
        "background only";
        if (!primitiveFirst) bindtap?.(event);
        press?.onPress({ api: root.api, event });
        if (primitiveFirst) bindtap?.(event);
      },
      mainThreadOnTap: press ? mainThreadOnTap : undefined,
      mainThreadOnTouchStart: press ? mainThreadOnTouchStart : undefined,
      mainThreadOnTouchEnd: press ? mainThreadOnTouchEnd : undefined,
      mainThreadOnTouchCancel: press ? mainThreadOnTouchCancel : undefined,
    });

    // press가 없는 slot은 사용자 이벤트 props를 그대로 통과시킨다.
    const native: ViewProps = { ...binding.native?.(state) };
    const userProps = press ? rest : props;
    for (const key of Object.keys(userProps)) {
      const value = Reflect.get(userProps, key);
      if (value !== undefined) Reflect.set(native, key, value);
    }

    const eventProps: ViewProps = press
      ? {
          bindtap: pressHandlers.bindtap,
          bindtouchstart: compose(bindtouchstart, pressHandlers.bindtouchstart),
          bindtouchend: compose(bindtouchend, pressHandlers.bindtouchend),
          bindtouchcancel: compose(bindtouchcancel, pressHandlers.bindtouchcancel),
          ...(pressHandlers["main-thread:bindtap"]
            ? { "main-thread:bindtap": pressHandlers["main-thread:bindtap"] }
            : {}),
          ...(pressHandlers["main-thread:bindtouchstart"]
            ? { "main-thread:bindtouchstart": pressHandlers["main-thread:bindtouchstart"] }
            : {}),
          ...(pressHandlers["main-thread:bindtouchend"]
            ? { "main-thread:bindtouchend": pressHandlers["main-thread:bindtouchend"] }
            : {}),
          ...(pressHandlers["main-thread:bindtouchcancel"]
            ? { "main-thread:bindtouchcancel": pressHandlers["main-thread:bindtouchcancel"] }
            : {}),
        }
      : {};

    const stableProps = useShallowStable({ ...eventProps, ...native });

    return {
      state: Object.assign({}, state, { pressed }),
      props: stableProps as PartProps<Bindings[Slot]>,
    };
  }

  return { useRoot, useSelector, useSlotState, usePart, attachInstance, getInstance };
}
