import {
  runOnBackground,
  runOnMainThread,
  useCallback,
  useContext,
  useEffect,
  useMainThreadRef,
  useMemo,
  useRef,
} from "@lynx-js/react";
import { useMemoizedFn } from "@lynx-js/lynx-ui-common";
import type { IntrinsicElements, MainThread } from "@lynx-js/types";
import {
  LONG_PRESS_DURATION,
  cancelPress,
  createPressDecision,
  endPress,
  movePress,
  startPress,
} from "./press-decision" with { runtime: "shared" };
import type { PressDecision, PressEnvironment } from "./press-decision";
import { PressDelayContext, ScrollContainerContext } from "./PressContexts";

type ViewProps = IntrinsicElements["view"];
type MainThreadTouchHandler = NonNullable<ViewProps["main-thread:bindtouchstart"]>;
type TapHandler = NonNullable<ViewProps["bindtap"]>;
type MainThreadTapHandler = NonNullable<ViewProps["main-thread:bindtap"]>;

export interface UseMainThreadPressOptions {
  /** 터치를 무시하고 진행 중인 press를 해제합니다. 사용자 터치 handler는 계속 실행됩니다. */
  disabled?: boolean;
  /** `pressed`가 바뀔 때만 Background Thread에서 실행합니다. */
  onPressedChange?: (pressed: boolean) => void;
  /** 판정과 같은 이벤트에서 Main Thread로 실행합니다. 예: Scale Feedback. */
  mainThreadOnPressedChange?: (pressed: boolean) => void;
  /**
   * press가 `longPressDuration` 동안 표시되면 Background Thread에서 한 번 실행합니다. 손을 뗀 뒤
   * 이어지는 tap은 `onTap`·`mainThreadOnTap`을 실행하지 않습니다.
   */
  onLongPress?: () => void;
  /** long press로 판정될 때 Main Thread에서 실행합니다. */
  mainThreadOnLongPress?: () => void;
  /** @default 500 */
  longPressDuration?: number;
  /** `bindtap`으로 반환합니다. disabled인 동안과 long press 뒤에는 건너뜁니다. */
  onTap?: TapHandler;
  /** `main-thread:bindtap`으로 반환합니다. disabled인 동안과 long press 뒤에는 건너뜁니다. */
  mainThreadOnTap?: MainThreadTapHandler;
  /** consumer handler입니다. 각 handler는 같은 이벤트의 press 판정보다 먼저 실행됩니다. */
  mainThreadOnTouchStart?: MainThreadTouchHandler;
  mainThreadOnTouchMove?: MainThreadTouchHandler;
  mainThreadOnTouchEnd?: MainThreadTouchHandler;
  mainThreadOnTouchCancel?: MainThreadTouchHandler;
}

export interface MainThreadPressProps {
  "main-thread:bindtouchstart": MainThreadTouchHandler;
  /**
   * press 지연, long press, consumer handler 중 하나가 있을 때만 바인딩해, 그 밖의 움직임에서는
   * handler를 실행하지 않습니다.
   */
  "main-thread:bindtouchmove"?: MainThreadTouchHandler;
  "main-thread:bindtouchend": MainThreadTouchHandler;
  "main-thread:bindtouchcancel": MainThreadTouchHandler;
  bindtap?: TapHandler;
  "main-thread:bindtap"?: MainThreadTapHandler;
}

interface ElementPAPI {
  __GetParent?: (element: unknown) => unknown;
  __GetTag: (element: unknown) => string;
}

function isInScrollContainer(element: MainThread.Element | null): boolean {
  "main thread";

  if (!element) return false;
  // MainThread.Element does not expose its parent, so walk the raw element with Element PAPI.
  // Read through globalThis so the worklet transform does not capture the globals as closure values.
  const { __GetParent, __GetTag } = globalThis as unknown as ElementPAPI;
  if (typeof __GetParent !== "function") return false;
  let node = __GetParent((element as MainThread.Element & { element?: unknown }).element);

  while (node) {
    const tag = __GetTag(node);
    if (tag === "scroll-view" || tag === "list") return true;
    node = __GetParent(node);
  }

  return false;
}

function toPressDelay(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * 요소가 눌린 것처럼 보이는 시점을 모두 Main Thread에서 판정합니다.
 *
 * scroll container 밖에서는 touchstart에 press가 시작됩니다. `PressDelayContext`의 지연이 있는
 * `scroll-view`나 `list` 안에서는 iOS `delaysContentTouches`처럼 동작합니다. 지연 뒤에 press가
 * 시작되고, 10px보다 많이 움직이면 취소되며, 그 전에 뗀 tap은 짧은 press를 표시합니다.
 * `onPressedChange`는 `pressed`가 바뀔 때만 Background Thread로 넘어갑니다.
 *
 * `onLongPress`나 `mainThreadOnLongPress`가 있으면 `longPressDuration` 동안 표시된 press가 long
 * press가 됩니다. 손을 뗄 때까지 press가 표시되고 이어지는 tap은 건너뜁니다. 그 전에 10px보다 많이
 * 움직이면 long press가 되지 않습니다.
 */
export function useMainThreadPress(options: UseMainThreadPressOptions = {}): MainThreadPressProps {
  const {
    disabled = false,
    onPressedChange,
    mainThreadOnPressedChange,
    onLongPress,
    mainThreadOnLongPress,
    longPressDuration = LONG_PRESS_DURATION,
    onTap,
    mainThreadOnTap,
    mainThreadOnTouchStart,
    mainThreadOnTouchMove,
    mainThreadOnTouchEnd,
    mainThreadOnTouchCancel,
  } = options;

  const delay = toPressDelay(useContext(PressDelayContext));
  const scrollContainer = useContext(ScrollContainerContext);
  // Created on the Main Thread so the decision never shares an object with the Background init value.
  const decisionRef = useMainThreadRef<PressDecision | null>(null);
  const hasBackgroundListener = onPressedChange !== undefined;
  const handlesLongPress = onLongPress !== undefined || mainThreadOnLongPress !== undefined;

  // The Background tap check needs the long press even when only the Main Thread listens to it.
  const hasBackgroundLongPress =
    handlesLongPress && (onLongPress !== undefined || onTap !== undefined);

  const longPressedRef = useRef(false);

  const notifyBackground = useMemoizedFn((pressed: boolean) => {
    "background only";
    onPressedChange?.(pressed);
  });

  const notifyLongPress = useMemoizedFn(() => {
    "background only";
    longPressedRef.current = true;
    onLongPress?.();
  });

  const resetLongPress = useMemoizedFn(() => {
    "background only";
    longPressedRef.current = false;
  });

  // The long press is posted to the Background Thread before the release that produces the tap,
  // so the flag is already set when that tap arrives.
  const handleTap = useMemoizedFn((...args: Parameters<TapHandler>) => {
    "background only";

    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }

    if (disabled) return;
    onTap?.(...args);
  });

  const getDecision = useCallback((): PressDecision => {
    "main thread";

    if (!decisionRef.current) decisionRef.current = createPressDecision();
    return decisionRef.current;
  }, [decisionRef]);

  const createEnvironment = useCallback((): PressEnvironment => {
    "main thread";

    return {
      scheduler: {
        setTimeout: (callback, ms) => setTimeout(callback, ms),
        clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
      },
      onPressedChange: (pressed) => {
        mainThreadOnPressedChange?.(pressed);
        if (hasBackgroundListener) runOnBackground(notifyBackground)(pressed);
      },
      longPress: handlesLongPress
        ? {
            duration: longPressDuration,
            onLongPress: () => {
              mainThreadOnLongPress?.();
              if (hasBackgroundLongPress) runOnBackground(notifyLongPress)();
            },
          }
        : undefined,
    };
  }, [
    mainThreadOnPressedChange,
    hasBackgroundListener,
    notifyBackground,
    handlesLongPress,
    longPressDuration,
    mainThreadOnLongPress,
    hasBackgroundLongPress,
    notifyLongPress,
  ]);

  const handleTouchStart = useCallback(
    (event: MainThread.TouchEvent) => {
      "main thread";

      mainThreadOnTouchStart?.(event);
      const decision = getDecision();
      // A long press without a following tap leaves the Background flag set; clear it before this
      // touch can produce a tap.
      if (decision.longPressed && hasBackgroundLongPress) runOnBackground(resetLongPress)();
      decision.longPressed = false;
      if (disabled) return;

      const inScroll =
        delay > 0 &&
        (scrollContainer ?? isInScrollContainer(event.currentTarget as MainThread.Element));

      if (inScroll || handlesLongPress) {
        startPress(
          decision,
          createEnvironment(),
          event.detail.x,
          event.detail.y,
          inScroll ? delay : 0,
        );
      } else {
        startPress(decision, createEnvironment(), 0, 0, 0);
      }
    },
    [
      mainThreadOnTouchStart,
      disabled,
      delay,
      scrollContainer,
      getDecision,
      handlesLongPress,
      hasBackgroundLongPress,
      resetLongPress,
      createEnvironment,
    ],
  );

  const handleTouchMove = useCallback(
    (event: MainThread.TouchEvent) => {
      "main thread";

      mainThreadOnTouchMove?.(event);
      movePress(getDecision(), createEnvironment(), event.detail.x, event.detail.y);
    },
    [mainThreadOnTouchMove, getDecision, createEnvironment],
  );

  const handleTouchEnd = useCallback(
    (event: MainThread.TouchEvent) => {
      "main thread";

      mainThreadOnTouchEnd?.(event);
      endPress(getDecision(), createEnvironment());
    },
    [mainThreadOnTouchEnd, getDecision, createEnvironment],
  );

  const handleTouchCancel = useCallback(
    (event: MainThread.TouchEvent) => {
      "main thread";

      mainThreadOnTouchCancel?.(event);
      cancelPress(getDecision(), createEnvironment());
    },
    [mainThreadOnTouchCancel, getDecision, createEnvironment],
  );

  const handleMainThreadTap = useMemo<MainThreadTapHandler | undefined>(
    () =>
      mainThreadOnTap
        ? (event) => {
            "main thread";

            if (disabled || getDecision().longPressed) return;
            mainThreadOnTap(event);
          }
        : undefined,
    [mainThreadOnTap, disabled, getDecision],
  );

  const releaseOnMainThread = useCallback(() => {
    "main thread";

    cancelPress(getDecision(), createEnvironment());
  }, [getDecision, createEnvironment]);

  const hasMountedRef = useRef(false);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }

    if (disabled) runOnMainThread(releaseOnMainThread)();
  }, [disabled]);

  return useMemo<MainThreadPressProps>(
    () => ({
      "main-thread:bindtouchstart": handleTouchStart,
      ...(delay > 0 || handlesLongPress || mainThreadOnTouchMove
        ? { "main-thread:bindtouchmove": handleTouchMove }
        : {}),
      "main-thread:bindtouchend": handleTouchEnd,
      "main-thread:bindtouchcancel": handleTouchCancel,
      ...(onTap ? { bindtap: handleTap } : {}),
      ...(handleMainThreadTap ? { "main-thread:bindtap": handleMainThreadTap } : {}),
    }),
    [
      delay,
      handlesLongPress,
      mainThreadOnTouchMove,
      onTap,
      handleTap,
      handleMainThreadTap,
      handleTouchStart,
      handleTouchMove,
      handleTouchEnd,
      handleTouchCancel,
    ],
  );
}
