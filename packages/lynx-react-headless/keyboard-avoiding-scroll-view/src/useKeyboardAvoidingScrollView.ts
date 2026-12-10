import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Provider,
  type Ref,
} from "@lynx-js/react";
import type { IntrinsicElements, NodesRef } from "@lynx-js/types";

import {
  createKeyboardAvoidingEngine,
  type KeyboardAvoidancePlacement,
  type KeyboardAvoidingEngine,
  type KeyboardAvoidingScheduler,
} from "./engine.js";
import { lynxKeyboardEventSource } from "./keyboard-event-source.js";
import { lynxKeyboardAvoidingNativeDriver } from "./native-driver.js";
import { mergeStyle } from "./mergeStyle.js";
import { useComposedNodeRef, type NodeRefObject } from "./useComposedNodeRef.js";
import type { UseKeyboardAvoidingScrollViewContext } from "./useKeyboardAvoidingScrollViewContext.js";

type ViewProps = IntrinsicElements["view"];
type LayoutChangeHandler = NonNullable<ViewProps["bindlayoutchange"]>;

export type KeyboardAvoidingScrollBehavior = "smooth" | "instant";

/**
 * focus된 native 입력 하나를 회피 대상으로 등록하는 값입니다.
 * 키보드가 열리면 `fieldRef` → `controlRef` → `nativeRef` 순서로 safe area에 들어가는 가장 큰 영역을 고릅니다.
 */
export interface KeyboardAvoidanceRegistration {
  /** 등록을 구분하는 객체입니다. 입력이 mount된 동안 같은 객체를 유지합니다. */
  owner: object;
  /** focus된 native `<input>`·`<textarea>`의 ref입니다. */
  nativeRef: { current: NodesRef | null };
  /** 입력 테두리처럼 native 입력을 감싸는 영역의 ref입니다. */
  controlRef?: { current: NodesRef | null };
  /** label·description·footer까지 포함한 Field 전체의 ref입니다. */
  fieldRef?: { current: NodesRef | null };
  /**
   * `false`이면 등록하지 않고 현재 활성 입력의 회피를 해제합니다.
   * disabled·readOnly 입력은 `false`를 넘깁니다.
   * @default true
   */
  enabled?: boolean;
}

export interface UseKeyboardAvoidingScrollViewProps {
  /** Root `<view>`와 함께 연결할 ref입니다. */
  ref?: Ref<NodesRef>;
  /** Root `<view>`의 style입니다. 기본 `display`·`flexDirection`보다 사용자 값이 우선합니다. */
  style?: ViewProps["style"];
  /** 사용자 handler를 호출하고 Root 위치·크기 변화에 따른 회피 위치 재계산을 예약합니다. */
  bindlayoutchange?: ViewProps["bindlayoutchange"];
  /**
   * 키보드와 활성 입력 영역 사이에 확보할 간격(px)입니다. Footer가 있으면 Footer와 활성 입력 영역 사이의 간격입니다.
   * @default 24
   */
  keyboardGap?: number;
  /**
   * 회피 위치로 이동할 때 사용할 스크롤 방식입니다.
   * @default "smooth"
   */
  scrollBehavior?: KeyboardAvoidingScrollBehavior;
}

/**
 * Avoidance engine and nodes that Root passes down to Content·Footer.
 * @internal
 */
export interface KeyboardAvoidingScrollViewRootContextValue {
  engine: KeyboardAvoidingEngine<NodesRef>;
  scrollRef: NodeRefObject;
  spacerRef: NodeRefObject;
  /**
   * Distance (px) to move the Footer up. Equals the height of the Root bottom covered by the
   * keyboard.
   */
  footerOffset: number;
  /**
   * Whether the Footer's first position is settled. Until then, the Footer is hidden so a wrong
   * position is not shown.
   */
  footerPlaced: boolean;
  /**
   * `true` from the update after the Footer settles and an input is focused. Until then, movement
   * is not animated.
   */
  footerTransitionEnabled: boolean;
  /**
   * Provider value used by inputs inside the Footer to register. These inputs do not scroll
   * Content.
   */
  footerContext: UseKeyboardAvoidingScrollViewContext;
  /** Called when the Footer mounts; the returned function is called when it unmounts. */
  registerFooter(): () => void;
}

/** @internal */
export interface UseKeyboardAvoidingScrollViewReturn {
  /**
   * Provider value used by inputs inside Content to register. Same object for the engine's
   * lifetime.
   */
  context: UseKeyboardAvoidingScrollViewContext;
  rootContext: KeyboardAvoidingScrollViewRootContextValue;
  /**
   * Default props of the Root `<view>`. User style takes precedence, and the layout handler and ref
   * are composed.
   */
  rootProps: {
    ref: Ref<NodesRef>;
    style: NonNullable<ViewProps["style"]>;
    bindlayoutchange: LayoutChangeHandler;
    flatten: false;
  };
}

const lynxKeyboardAvoidingScheduler: KeyboardAvoidingScheduler = {
  scheduleFrame(callback) {
    "background only";

    const frame = requestAnimationFrame(() => {
      "background only";
      void callback();
    });

    return () => {
      "background only";
      cancelAnimationFrame(frame);
    };
  },
  scheduleTimer(callback, delayMs) {
    "background only";

    const timer = setTimeout(() => {
      "background only";
      void callback();
    }, delayMs);

    return () => {
      "background only";
      clearTimeout(timer);
    };
  },
};

function createRegistrationContext(
  engine: KeyboardAvoidingEngine<NodesRef>,
  placement: KeyboardAvoidancePlacement,
  onFocus: () => void,
): UseKeyboardAvoidingScrollViewContext {
  return {
    focus(registration) {
      "background only";
      onFocus();
      engine.focus(placement === "footer" ? { ...registration, placement } : registration);
    },
    blur(owner) {
      "background only";
      engine.blur(owner);
    },
    layoutChanged(owner) {
      "background only";
      engine.layoutChanged(owner);
    },
    unregister(owner) {
      "background only";
      engine.unregister(owner);
    },
  };
}

const KeyboardAvoidingScrollViewRootContext =
  createContext<KeyboardAvoidingScrollViewRootContextValue | null>(null);

/** @internal */
export const KeyboardAvoidingScrollViewRootProvider: Provider<KeyboardAvoidingScrollViewRootContextValue | null> =
  KeyboardAvoidingScrollViewRootContext.Provider;

/** @internal */
export function useKeyboardAvoidingScrollViewRootContext(
  part: string,
): KeyboardAvoidingScrollViewRootContextValue {
  const context = useContext(KeyboardAvoidingScrollViewRootContext);

  if (!context) {
    throw new Error(`${part} must be used within a KeyboardAvoidingScrollViewRoot`);
  }

  return context;
}

/**
 * @platform Lynx
 *
 * Owns keyboard subscription, input registration, measurement, scroll scheduling, pausing auto
 * movement during user scroll, and Footer position. The Content `<scroll-view>` avoids the keyboard
 * with a spacer and scroll position, and the Footer moves up by the height of Root covered by the
 * keyboard.
 * @internal
 */
export function useKeyboardAvoidingScrollView(
  props: UseKeyboardAvoidingScrollViewProps = {},
): UseKeyboardAvoidingScrollViewReturn {
  const {
    ref: forwardedRef,
    style,
    bindlayoutchange: userBindLayoutChange,
    keyboardGap = 24,
    scrollBehavior = "smooth",
  } = props;

  const rootRef = useRef<NodesRef | null>(null);
  const scrollRef = useRef<NodesRef | null>(null);
  const spacerRef = useRef<NodesRef | null>(null);
  const footerCountRef = useRef(0);
  const keyboardGapRef = useRef(keyboardGap);
  const committedKeyboardGapRef = useRef(keyboardGap);
  const scrollBehaviorRef = useRef(scrollBehavior);
  const [footerOffset, setFooterOffset] = useState(0);
  const [footerPlaced, setFooterPlaced] = useState(false);
  const [footerTransitionEnabled, setFooterTransitionEnabled] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);

  keyboardGapRef.current = keyboardGap;
  scrollBehaviorRef.current = scrollBehavior;

  const engine = useMemo(
    () =>
      createKeyboardAvoidingEngine<NodesRef>({
        driver: lynxKeyboardAvoidingNativeDriver,
        scheduler: lynxKeyboardAvoidingScheduler,
        getRootNode: () => rootRef.current,
        getScrollNode: () => scrollRef.current,
        getSpacerNode: () => spacerRef.current,
        hasFooter: () => footerCountRef.current > 0,
        setFooterOffset,
        onEvaluated: () => {
          "background only";

          // A position placed before Android's initial state (navigation bar height) arrives is not
          // treated as the first position.
          if (footerCountRef.current > 0 && lynxKeyboardEventSource.getInitialStateDelay() === 0) {
            setFooterPlaced(true);
          }
        },
        getKeyboardGap: () => keyboardGapRef.current,
        getToolbarHeight: () => 0,
        getSmooth: () => scrollBehaviorRef.current === "smooth",
      }),
    [],
  );

  const ref = useComposedNodeRef(rootRef, forwardedRef);

  const markInputFocused = useCallback(() => {
    "background only";
    setInputFocused(true);
  }, []);

  const context = useMemo(
    () => createRegistrationContext(engine, "content", markInputFocused),
    [engine, markInputFocused],
  );

  const footerContext = useMemo(
    () => createRegistrationContext(engine, "footer", markInputFocused),
    [engine, markInputFocused],
  );

  useEffect(() => {
    const unsubscribe = lynxKeyboardEventSource.subscribe((state) => {
      "background only";
      engine.keyboardChanged(state);
    });

    // Even on screens where no initial state arrives, re-evaluate after the wait time so the Footer
    // becomes visible.
    const initialStateDelay = lynxKeyboardEventSource.getInitialStateDelay();

    const cancelInitialStateWait =
      initialStateDelay > 0
        ? lynxKeyboardAvoidingScheduler.scheduleTimer(() => {
            engine.viewportChanged();
          }, initialStateDelay)
        : null;

    return () => {
      cancelInitialStateWait?.();
      unsubscribe();
      engine.dispose();
    };
  }, [engine]);

  useEffect(() => {
    if (Object.is(committedKeyboardGapRef.current, keyboardGap)) return;

    committedKeyboardGapRef.current = keyboardGap;
    engine.viewportChanged();
  }, [engine, keyboardGap]);

  // Enabling transition in the same update that settles the value animates even the first position
  // on Lynx devices. Enable it in the update after the first evaluation finishes. Movement before
  // input focus also counts as the first position. Lynx Go may send the navigation bar height as a
  // keyboard event after the first evaluation.
  useEffect(() => {
    setFooterTransitionEnabled(footerPlaced && inputFocused);
  }, [footerPlaced, inputFocused]);

  const registerFooter = useCallback(() => {
    "background only";

    footerCountRef.current += 1;
    engine.viewportChanged();

    return () => {
      "background only";

      footerCountRef.current -= 1;
      // Do not animate the first position of a remounted Footer either.
      if (footerCountRef.current === 0) setFooterPlaced(false);
      engine.viewportChanged();
    };
  }, [engine]);

  const handleLayoutChange = useCallback<LayoutChangeHandler>(
    (...args) => {
      "background only";

      userBindLayoutChange?.(...args);
      engine.viewportChanged();
    },
    [engine, userBindLayoutChange],
  );

  const rootStyle = useMemo(
    () => mergeStyle({ display: "flex", flexDirection: "column" }, style),
    [style],
  );

  const rootContext = useMemo<KeyboardAvoidingScrollViewRootContextValue>(
    () => ({
      engine,
      scrollRef,
      spacerRef,
      footerOffset,
      footerPlaced,
      footerTransitionEnabled,
      footerContext,
      registerFooter,
    }),
    [engine, footerOffset, footerPlaced, footerTransitionEnabled, footerContext, registerFooter],
  );

  return useMemo<UseKeyboardAvoidingScrollViewReturn>(
    () => ({
      context,
      rootContext,
      rootProps: {
        ref,
        style: rootStyle,
        bindlayoutchange: handleLayoutChange,
        flatten: false,
      },
    }),
    [context, rootContext, ref, rootStyle, handleLayoutChange],
  );
}
