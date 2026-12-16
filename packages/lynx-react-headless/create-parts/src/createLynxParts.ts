// Lynx adapter for headless-core. Returns part hooks and props only; components must render
// intrinsic elements with literal JSX to preserve Lynx static snapshot analysis.

import { useEffect, useRef, useState } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import {
  useMainThreadPress,
  usePressTap,
  type UsePressTapReturn,
} from "@seed-design/lynx-react-use-press-tap";
import type { Primitive, PrimitiveInstance } from "@seed-design/headless-core";

type ViewProps = IntrinsicElements["view"];
type TapEvent = Parameters<NonNullable<ViewProps["bindtap"]>>[0];
type TouchHandler = NonNullable<ViewProps["bindtouchstart"]>;
type PressProps = Omit<UsePressTapReturn, "pressed">;

/** @internal */
export interface LynxPartOptions {
  key?: string;
  /**
   * Blocks press for this part in addition to the binding's `disabled`, for state the primitive
   * does not own such as a disabled keyed item.
   */
  disabled?: boolean;
  /**
   * Main Thread reaction to the press decision that also drives `interaction.pressed`, e.g. the
   * `mainThreadOnPressedChange` of Scale Feedback.
   */
  mainThreadOnPressedChange?: (pressed: boolean) => void;
}

type SlotStateOf<Slots, Slot extends keyof Slots> = Slots[Slot] extends (
  ...args: never[]
) => infer SlotState
  ? SlotState
  : never;

/** @internal */
export interface LynxPartContext<Api> {
  api: Api;
  /** The key passed to `usePart`, such as an item value. Empty for unkeyed parts. */
  key: string;
}

type EventPropKey =
  | `bind${string}`
  | `catch${string}`
  | `capture-bind${string}`
  | `capture-catch${string}`
  | `global-bind${string}`
  | `main-thread:${string}`;

/**
 * Native attributes of a part, such as `accessibility-*` and `flatten`. Event props are excluded:
 * the `press` binding composes them with user handlers and keeps them referentially stable.
 * @internal
 */
export type LynxPartAttrs = {
  [Key in keyof ViewProps as Key extends EventPropKey ? never : Key]?: ViewProps[Key];
} & { [Key in EventPropKey]?: never };

/** @internal */
export interface LynxPartBinding<SlotState, Api> {
  press?: {
    onPress: (context: { api: Api; event: TapEvent; key: string; state: SlotState }) => void;
    disabled?: (state: SlotState) => boolean;
    /** @default true */
    trackPressed?: boolean;
  };
  /** Default attributes derived from slot state; user props with the same key take precedence. */
  attrs?: (state: SlotState, context: LynxPartContext<Api>) => LynxPartAttrs;
}

/** @internal */
export type LynxPartBindings<Slots, Api> = {
  [Slot in keyof Slots]?: LynxPartBinding<SlotStateOf<Slots, Slot>, Api>;
};

/** @internal */
export interface LynxRoot<Options, State, Api> {
  instance: PrimitiveInstance<Options, State, Api>;
  api: Api;
  options: Options;
  state: State;
}

/** @internal */
export interface LynxPartInteraction {
  /**
   * Decided on the Main Thread: delayed and cancelled by scrolling inside scroll containers, and
   * shown briefly for a short tap. Changes are the only press updates that reach the Background.
   */
  pressed: boolean;
}

/** @internal */
export interface LynxPart<SlotState, Props> {
  state: SlotState;
  interaction: LynxPartInteraction;
  props: Props;
}

/** @internal */
export type LynxPartRoot<Options, State, Api> = Pick<
  LynxRoot<Options, State, Api>,
  "api" | "options" | "state"
> & {
  instance?: PrimitiveInstance<Options, State, Api>;
};

type PartProps<Binding> = Binding extends { press: object } ? ViewProps & PressProps : ViewProps;

function compose(user: TouchHandler | undefined, own: TouchHandler): TouchHandler {
  if (!user) return own;

  return (event) => {
    user(event);
    own(event);
  };
}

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

/** @internal */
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

  function attachInstance(key: object, instance: Instance) {
    instances.set(key, instance);
  }

  function getInstance(key: object): Instance | undefined {
    return instances.get(key);
  }

  function useRoot(
    options: Options,
    {
      subscribe = true,
    }: {
      subscribe?: boolean;
    } = {},
  ): LynxRoot<Options, State, Api> {
    // Runs on both threads; instance creation only allocates closures.
    const [instance] = useState(() => primitive.create(options));

    // Safe during render because `setOptions` updates the reference without notifying listeners.
    instance.setOptions(options);
    const state = instance.resolve(options);
    const renderedState = useRef(state);
    renderedState.current = state;
    const [, setVersion] = useState(instance.version);

    useEffect(() => {
      if (!subscribe) return;

      const update = () => {
        if (!shallowEqual(instance.get(), renderedState.current)) {
          setVersion(instance.version());
        }
      };

      const unsubscribe = instance.subscribe(update);

      // Catch changes that happened between render and effect subscription.
      update();
      return unsubscribe;
    }, [instance, subscribe]);

    useEffect(() => {
      instance.syncControlled();
    });

    return { instance, api: instance.api, options, state };
  }

  function useSelector<Selected>(
    instance: Instance | undefined,
    selector: (state: State, options: Options) => Selected,
    isEqual: (a: Selected, b: Selected) => boolean = Object.is,
  ): Selected | undefined {
    const selected = instance ? selector(instance.get(), instance.options()) : undefined;
    const [, rerender] = useState(0);
    const latest = useRef({ selector, isEqual, selected });
    latest.current = { selector, isEqual, selected };

    useEffect(() => {
      if (!instance) return;

      const check = () => {
        const { selector: current, isEqual: equal, selected: rendered } = latest.current;

        if (!equal(current(instance.get(), instance.options()), rendered as Selected)) {
          rerender((count) => count + 1);
        }
      };

      const unsubscribe = instance.subscribe(check);

      // Catch changes that happened between render and effect subscription.
      check();
      return unsubscribe;
    }, [instance]);

    return selected;
  }

  function useSlotState<Slot extends keyof Slots & string>(
    slot: Slot,
    instance: Instance | undefined,
    key = "",
  ): SlotStateOf<Slots, Slot> | undefined {
    return useSelector(
      instance,
      (state, options) =>
        primitive.definition.slots[slot](state, options, key) as SlotStateOf<Slots, Slot>,
      shallowEqual,
    );
  }

  function usePart<Slot extends keyof Slots & string>(
    slot: Slot,
    root: LynxPartRoot<Options, State, Api>,
    props: ViewProps,
    { key = "", disabled: partDisabled = false, mainThreadOnPressedChange }: LynxPartOptions = {},
  ): LynxPart<SlotStateOf<Slots, Slot>, PartProps<Bindings[Slot]>> {
    const binding: LynxPartBinding<SlotStateOf<Slots, Slot>, Api> = bindings[slot] ?? {};
    const press = binding.press;

    const currentState = root.instance ? root.instance.get() : root.state;
    const currentOptions = root.instance ? root.instance.options() : root.options;

    const state = primitive.definition.slots[slot](
      currentState,
      currentOptions,
      key,
    ) as SlotStateOf<Slots, Slot>;

    const disabled = !press || partDisabled || (press.disabled?.(state) ?? false);

    const {
      bindtap,
      bindtouchstart,
      bindtouchend,
      bindtouchcancel,
      "main-thread:bindtap": mainThreadOnTap,
      "main-thread:bindtouchstart": mainThreadOnTouchStart,
      "main-thread:bindtouchmove": mainThreadOnTouchMove,
      "main-thread:bindtouchend": mainThreadOnTouchEnd,
      "main-thread:bindtouchcancel": mainThreadOnTouchCancel,
      ...rest
    } = props;

    const trackPressed = press?.trackPressed ?? true;
    const [pressed, setPressed] = useState(false);

    const { pressed: _tapPressed, ...pressHandlers } = usePressTap({
      disabled,
      trackPressed: false,
      onTap: (event: TapEvent) => {
        "background only";
        bindtap?.(event);
        press?.onPress({ api: root.api, event, key, state });
      },
      mainThreadOnTap: press ? mainThreadOnTap : undefined,
    });

    const mainThreadPressHandlers = useMainThreadPress({
      disabled,
      onPressedChange: press && trackPressed ? setPressed : undefined,
      mainThreadOnPressedChange: press ? mainThreadOnPressedChange : undefined,
      mainThreadOnTouchStart,
      mainThreadOnTouchMove,
      mainThreadOnTouchEnd,
      mainThreadOnTouchCancel,
    });

    const attrs: ViewProps = { ...binding.attrs?.(state, { api: root.api, key }) };
    const userProps = press ? rest : props;

    for (const propKey of Object.keys(userProps)) {
      const value = Reflect.get(userProps, propKey);
      if (value !== undefined) Reflect.set(attrs, propKey, value);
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
          ...mainThreadPressHandlers,
        }
      : {};

    const stableProps = useShallowStable({ ...eventProps, ...attrs });

    return {
      state,
      interaction: { pressed: pressed && !disabled && trackPressed },
      props: stableProps as PartProps<Bindings[Slot]>,
    };
  }

  return { useRoot, useSelector, useSlotState, usePart, attachInstance, getInstance };
}
