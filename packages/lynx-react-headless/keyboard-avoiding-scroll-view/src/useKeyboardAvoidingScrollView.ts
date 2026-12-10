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
 * Registers one focused native input as an avoidance target. When the keyboard opens, picks the
 * largest region that fits the safe area, in the order `fieldRef` → `controlRef` → `nativeRef`.
 */
export interface KeyboardAvoidanceRegistration {
  /** Object that identifies the registration. Keep the same object while the input is mounted. */
  owner: object;
  /** Ref of the focused native `<input>`·`<textarea>`. */
  nativeRef: { current: NodesRef | null };
  /** Ref of the region wrapping the native input, such as the input border. */
  controlRef?: { current: NodesRef | null };
  /** Ref of the whole Field, including label·description·footer. */
  fieldRef?: { current: NodesRef | null };
  /**
   * If `false`, does not register and releases avoidance for the current active input.
   * Disabled·readOnly inputs pass `false`.
   * @default true
   */
  enabled?: boolean;
}

export interface UseKeyboardAvoidingScrollViewProps {
  /** Ref to connect to the Root `<view>`. */
  ref?: Ref<NodesRef>;
  /**
   * Style of the Root `<view>`. User values take precedence over the default
   * `display`·`flexDirection`.
   */
  style?: ViewProps["style"];
  /**
   * Calls the user handler and schedules recomputation of the avoidance position on Root
   * position·size changes.
   */
  bindlayoutchange?: ViewProps["bindlayoutchange"];
  /**
   * Gap (px) to keep between the keyboard and the active input region. With a Footer, the gap
   * between the Footer and the active input region.
   * @default 24
   */
  keyboardGap?: number;
  /**
   * Scroll behavior used when moving to the avoidance position.
   * @default "smooth"
   */
  scrollBehavior?: KeyboardAvoidingScrollBehavior;
}

/** Avoidance engine and nodes that Root passes down to Content·Footer. */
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

export const KeyboardAvoidingScrollViewRootProvider: Provider<KeyboardAvoidingScrollViewRootContextValue | null> =
  KeyboardAvoidingScrollViewRootContext.Provider;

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
