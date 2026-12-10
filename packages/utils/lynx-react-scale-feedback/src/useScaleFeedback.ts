import {
  runOnMainThread,
  runOnBackground,
  useCallback,
  useContext,
  useEffect,
  useMainThreadRef,
  useMemo,
  useRef,
} from "@lynx-js/react";
import type { RefObject } from "@lynx-js/react";
import type { IntrinsicElements, MainThread, ViewProps } from "@lynx-js/types";
import {
  feedbackScaleDuration,
  feedbackScaleTimingFunction,
} from "@seed-design/lynx-css/scale-feedback";
import { useMainThreadPress } from "@seed-design/lynx-react-use-press-tap";

import { calculateScaleFeedback, isReducedMotion } from "./calculate-scale-feedback.js";
import { warnDeprecatedMotionGlobalProp } from "./deprecated-global-props.js";
import { PreferredMotionContext } from "./PreferredMotionContext.js";
import { useHostGlobalProps } from "./use-host-global-props.js";

type LynxViewProps = IntrinsicElements["view"] & ViewProps;

type MainThreadLayoutChangeHandler = NonNullable<LynxViewProps["main-thread:bindlayoutchange"]>;
type MainThreadTouchHandler = NonNullable<LynxViewProps["main-thread:bindtouchstart"]>;

interface SeedMotionGlobalProps {
  motion?: unknown;
}

interface ScaleFeedbackElement extends MainThread.Element {
  getComputedStyleProperty(styleName: string): string;
}

export interface UseScaleFeedbackOptions {
  /** 대상이 상호작용할 수 없는 동안 Scale Feedback을 끈다. */
  disabled?: boolean;
  /** Main Thread touchstart 직후 Background Thread에서 실행한다. */
  onTouchStart?: () => void;
  /** Main Thread touchend 직후 Background Thread에서 실행한다. */
  onTouchEnd?: () => void;
  /** Main Thread touchcancel 직후 Background Thread에서 실행한다. */
  onTouchCancel?: () => void;
}

export interface ScaleFeedbackTriggerProps {
  "main-thread:bindtouchstart": MainThreadTouchHandler;
  /** `SeedProvider`가 `pressDelay`를 설정한 동안에만 있다. 움직이면 지연된 press를 취소한다. */
  "main-thread:bindtouchmove"?: MainThreadTouchHandler;
  "main-thread:bindtouchend": MainThreadTouchHandler;
  "main-thread:bindtouchcancel": MainThreadTouchHandler;
}

/** 대상의 transform은 Scale Feedback이 관리한다. 다른 transform에는 별도 레이어를 쓴다. */
export interface ScaleFeedbackTargetProps {
  flatten: false;
  style: { transformOrigin: string };
  "main-thread:ref": NonNullable<LynxViewProps["main-thread:ref"]>;
  "main-thread:bindlayoutchange": MainThreadLayoutChangeHandler;
}

export interface UseScaleFeedbackReturn {
  /** 터치 이벤트를 받는 요소에 펼친다. */
  scaleFeedbackTriggerProps: ScaleFeedbackTriggerProps;
  /** 크기를 측정하고 scale을 적용할 요소에 펼친다. */
  scaleFeedbackTargetProps: ScaleFeedbackTargetProps;
}

function runScaleFeedback(
  targetRef: RefObject<ScaleFeedbackElement | null>,
  animationRef: RefObject<MainThread.Animation | null>,
  scale: number,
  duration: number,
) {
  "main thread";

  const target = targetRef.current;
  if (!target) return;

  let currentTransform = "scale(1)";

  try {
    currentTransform = target.getComputedStyleProperty("transform") || currentTransform;
  } catch {
    // Some non-native runtimes expose the method but cannot evaluate it.
  }

  animationRef.current?.cancel();

  animationRef.current = target.animate(
    [{ transform: currentTransform }, { transform: `scale(${scale})` }],
    {
      duration,
      easing: feedbackScaleTimingFunction,
      fill: "forwards",
    },
  );
}

function readScaleFeedbackScale(target: ScaleFeedbackElement | null): number | null {
  "main thread";

  if (!target) return null;

  let width = 0;
  let height = 0;

  try {
    // Retry at touchstart when no valid layout measurement is cached,
    // including targets that initially reported a 0x0 layout.
    width = Number.parseFloat(target.getComputedStyleProperty("width"));
    height = Number.parseFloat(target.getComputedStyleProperty("height"));
  } catch {
    return null;
  }

  if (width <= 0 || height <= 0 || Number.isNaN(width) || Number.isNaN(height)) return null;

  return calculateScaleFeedback(width, height);
}

// Declared statically: setting it from layoutchange on Android can leave a multi-line textarea
// on the same page at its min-height until the user types.
const targetStyle = { transformOrigin: "center center" };

function readDeprecatedReducedMotion(motion: unknown): boolean {
  if (motion !== undefined) warnDeprecatedMotionGlobalProp();
  return isReducedMotion(motion);
}

export interface UseScaleFeedbackTargetOptions {
  /** 대상이 상호작용할 수 없는 동안 scale을 즉시 되돌리고 press 변화를 무시한다. */
  disabled?: boolean;
}

export interface UseScaleFeedbackTargetReturn {
  /** 크기를 측정하고 scale을 적용할 요소에 펼친다. */
  scaleFeedbackTargetProps: ScaleFeedbackTargetProps;
  /**
   * press 판정에 반응하는 Main Thread 콜백이다. press를 판정하는 hook에 `mainThreadOnPressedChange`로
   * 넘겨 Scale Feedback과 pressed 상태가 같은 판정을 따르게 한다.
   */
  mainThreadOnPressedChange: (pressed: boolean) => void;
}

/**
 * 자체 터치 처리가 없는 Scale Feedback 대상이다. press를 판정하는 hook이
 * `mainThreadOnPressedChange`로 구동한다. Scale Feedback 없이 렌더링하려면 대상 props를 생략한다.
 */
export function useScaleFeedbackTarget(
  options: UseScaleFeedbackTargetOptions = {},
): UseScaleFeedbackTargetReturn {
  const { disabled = false } = options;
  const preferredMotion = useContext(PreferredMotionContext);
  const globalProps = useHostGlobalProps() as SeedMotionGlobalProps | undefined;

  const reducedMotion =
    preferredMotion !== undefined
      ? preferredMotion === "reduced"
      : readDeprecatedReducedMotion(globalProps?.motion);

  const targetRef = useMainThreadRef<ScaleFeedbackElement | null>(null);
  const animationRef = useMainThreadRef<MainThread.Animation>(null);
  const scaleRef = useMainThreadRef<number | null>(null);
  const suppressed = disabled || reducedMotion;
  const generationCounterRef = useRef(0);
  const generation = useMemo(() => ++generationCounterRef.current, [suppressed]);
  // A pending press timer keeps the callback from its touchstart. Callbacks created before the
  // latest suppression must stay silent even after suppression ends.
  const suppressedGenerationRef = useMainThreadRef(0);
  const hasMountedRef = useRef(false);

  const handleLayoutChange = useCallback(
    (event: MainThread.LayoutChangeEvent) => {
      "main thread";

      targetRef.current = event.currentTarget as ScaleFeedbackElement;
      const width = event.detail?.width ?? event.params?.width ?? 0;
      const height = event.detail?.height ?? event.params?.height ?? 0;

      if (width > 0 && height > 0) {
        scaleRef.current = calculateScaleFeedback(width, height);
      } else {
        scaleRef.current = null;
      }
    },
    [targetRef, scaleRef],
  );

  const mainThreadOnPressedChange = useCallback(
    (pressed: boolean) => {
      "main thread";

      if (suppressed || generation < suppressedGenerationRef.current) return;

      if (!pressed) {
        runScaleFeedback(targetRef, animationRef, 1, feedbackScaleDuration);
        return;
      }

      const scale = scaleRef.current ?? readScaleFeedbackScale(targetRef.current);
      if (scale === null) return;
      scaleRef.current = scale;
      runScaleFeedback(targetRef, animationRef, scale, feedbackScaleDuration);
    },
    [suppressed, generation, suppressedGenerationRef, targetRef, animationRef, scaleRef],
  );

  const suppress = useCallback(
    (suppressedGeneration: number) => {
      "main thread";

      suppressedGenerationRef.current = suppressedGeneration;
      runScaleFeedback(targetRef, animationRef, 1, 0);
    },
    [suppressedGenerationRef, targetRef, animationRef],
  );

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }

    if (suppressed) runOnMainThread(suppress)(generation);
  }, [suppressed]);

  const scaleFeedbackTargetProps = useMemo<ScaleFeedbackTargetProps>(
    () => ({
      flatten: false,
      style: targetStyle,
      "main-thread:ref": targetRef,
      "main-thread:bindlayoutchange": handleLayoutChange,
    }),
    [targetRef, handleLayoutChange],
  );

  return useMemo(
    () => ({ scaleFeedbackTargetProps, mainThreadOnPressedChange }),
    [scaleFeedbackTargetProps, mainThreadOnPressedChange],
  );
}

function useMainThreadCallback(callback: (() => void) | undefined) {
  return useMemo<MainThreadTouchHandler | undefined>(
    () =>
      callback
        ? () => {
            "main thread";
            runOnBackground(callback)();
          }
        : undefined,
    [callback],
  );
}

/**
 * Lynx Main Thread에서 SEED Scale Feedback을 적용한다.
 *
 * `scaleFeedbackTriggerProps`는 터치 이벤트를 받는 요소에, `scaleFeedbackTargetProps`는
 * scale을 적용할 요소에 펼친다. 두 객체를 한 요소에 적용하면 Self Scale, 서로 다른 요소에
 * 적용하면 Content Scale이 된다.
 *
 * 대상의 transform은 이 hook이 관리한다. 요소가 이미 translate, rotate 등 다른 transform을
 * 쓰면 별도 콘텐츠 레이어를 둔다.
 *
 * Lynx Engine 3.6 이상에서 지원한다. `SeedProvider`의 `preferredMotion: "reduced"`이면 scale을
 * 끈다. 이 값이 없으면 deprecated된 `GlobalProps.motion`을 대신 읽으며, 정확히 `"reduced"`일
 * 때만 scale을 끈다.
 *
 * press는 `@seed-design/lynx-react-use-press-tap`의 `useMainThreadPress`를 따른다.
 * `SeedProvider`에 `pressDelay`가 있으면 `scroll-view`나 `list` 안의 press는 지연 뒤에 시작하고,
 * 움직이면 취소되며, 지연 전에 손을 떼면 짧은 press를 재생한다. 터치 콜백은 항상 즉시 실행한다.
 */
export function useScaleFeedback(options: UseScaleFeedbackOptions = {}): UseScaleFeedbackReturn {
  const { disabled = false, onTouchStart, onTouchEnd, onTouchCancel } = options;

  const { scaleFeedbackTargetProps, mainThreadOnPressedChange } = useScaleFeedbackTarget({
    disabled,
  });

  const scaleFeedbackTriggerProps = useMainThreadPress({
    disabled,
    mainThreadOnPressedChange,
    mainThreadOnTouchStart: useMainThreadCallback(onTouchStart),
    mainThreadOnTouchEnd: useMainThreadCallback(onTouchEnd),
    mainThreadOnTouchCancel: useMainThreadCallback(onTouchCancel),
  });

  return useMemo(
    () => ({ scaleFeedbackTriggerProps, scaleFeedbackTargetProps }),
    [scaleFeedbackTriggerProps, scaleFeedbackTargetProps],
  );
}
