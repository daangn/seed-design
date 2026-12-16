import { runOnBackground, useEffect, useMemo, useState } from "@lynx-js/react";
import { useMemoizedFn } from "@lynx-js/lynx-ui-common";
import type { BaseTouchEvent, EventHandler, IntrinsicElements, Target } from "@lynx-js/types";

type MainThreadBindtap = IntrinsicElements["view"]["main-thread:bindtap"];
type MainThreadTouchHandler = NonNullable<IntrinsicElements["view"]["main-thread:bindtouchstart"]>;

type TouchHandler = EventHandler<BaseTouchEvent<Target>>;
type PressStateHandler = TouchHandler & (() => void);

export interface UsePressTapOptions {
  disabled?: boolean;
  /**
   * `false`이면 터치 이벤트가 `pressed` 상태를 갱신하지 않아, press feedback이 없는 요소가 터치마다
   * 다시 렌더링하지 않습니다. tap 처리는 그대로입니다.
   * @default true
   */
  trackPressed?: boolean;
  onTap?: TouchHandler;
  mainThreadOnTap?: MainThreadBindtap;
  /**
   * 소비자의 `main-thread:bindtouchstart`입니다. 이 handler를 실행한 뒤 눌림 상태 갱신을 Background로
   * 넘기는 합성 handler를 반환합니다. native는 같은 이벤트의 Background·Main Thread handler를 모두
   * 실행하지만 `@lynx-js/react/testing-library`는 한 key에 덮어쓰므로, 합성 handler로 두 환경의
   * 눌림 상태를 맞춥니다.
   */
  mainThreadOnTouchStart?: MainThreadTouchHandler;
  /** 소비자의 `main-thread:bindtouchend`입니다. 합성 방식은 `mainThreadOnTouchStart`와 같습니다. */
  mainThreadOnTouchEnd?: MainThreadTouchHandler;
  /** 소비자의 `main-thread:bindtouchcancel`입니다. 합성 방식은 `mainThreadOnTouchStart`와 같습니다. */
  mainThreadOnTouchCancel?: MainThreadTouchHandler;
}

export interface UsePressTapReturn {
  pressed: boolean;
  bindtap: TouchHandler;
  bindtouchstart: PressStateHandler;
  bindtouchend: PressStateHandler;
  bindtouchcancel: PressStateHandler;
  "main-thread:bindtap"?: MainThreadBindtap;
  "main-thread:bindtouchstart"?: MainThreadTouchHandler;
  "main-thread:bindtouchend"?: MainThreadTouchHandler;
  "main-thread:bindtouchcancel"?: MainThreadTouchHandler;
}

/**
 * Lynx 요소에 press·tap 상호작용 상태를 제공하는 Hook입니다.
 *
 * - 터치 이벤트로 `pressed` 상태를 추적합니다.
 * - `disabled`가 true이면 요소가 active 상태가 되지 않고 tap도 발생하지 않습니다.
 * - press 중에 요소가 disabled가 되면 active 상태를 해제합니다.
 * - `main-thread:bindtap`은 `mainThreadOnTap`을 전달했을 때만 포함합니다. ReactLynx는 제거된 Main
 *   Thread handler를 unbind하지 않고 빈 worklet으로 다시 등록하므로, disabled인 동안에도 바인딩을
 *   유지하고 consumer handler만 건너뜁니다.
 * - `main-thread:bindtouch*`는 대응하는 consumer handler를 전달했을 때만 포함합니다.
 *   consumer handler를 먼저 실행한 뒤 press 상태 갱신을 Background로 넘깁니다.
 */
export function usePressTap(options: UsePressTapOptions = {}): UsePressTapReturn {
  const {
    disabled = false,
    trackPressed = true,
    onTap,
    mainThreadOnTap,
    mainThreadOnTouchStart,
    mainThreadOnTouchEnd,
    mainThreadOnTouchCancel,
  } = options;

  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    if (disabled) setPressed(false);
  }, [disabled]);

  const press = useMemoizedFn(() => {
    "background only";
    if (disabled || !trackPressed) return;
    setPressed(true);
  });

  const reset = useMemoizedFn(() => {
    "background only";
    setPressed(false);
  });

  const handleTap = useMemoizedFn((...args: Parameters<TouchHandler>) => {
    "background only";
    if (disabled) return;
    setPressed(false);
    onTap?.(...args);
  });

  const mainThreadTap = useMemo<MainThreadBindtap>(
    () =>
      mainThreadOnTap
        ? (event) => {
            "main thread";
            if (disabled) return;
            mainThreadOnTap(event);
          }
        : undefined,
    [disabled, mainThreadOnTap],
  );

  const mainThreadTouchStart = useMemo<MainThreadTouchHandler | undefined>(
    () =>
      mainThreadOnTouchStart
        ? (event) => {
            "main thread";
            mainThreadOnTouchStart(event);
            runOnBackground(press)();
          }
        : undefined,
    [mainThreadOnTouchStart, press],
  );

  const mainThreadTouchEnd = useMemo<MainThreadTouchHandler | undefined>(
    () =>
      mainThreadOnTouchEnd
        ? (event) => {
            "main thread";
            mainThreadOnTouchEnd(event);
            runOnBackground(reset)();
          }
        : undefined,
    [mainThreadOnTouchEnd, reset],
  );

  const mainThreadTouchCancel = useMemo<MainThreadTouchHandler | undefined>(
    () =>
      mainThreadOnTouchCancel
        ? (event) => {
            "main thread";
            mainThreadOnTouchCancel(event);
            runOnBackground(reset)();
          }
        : undefined,
    [mainThreadOnTouchCancel, reset],
  );

  return useMemo<UsePressTapReturn>(
    () => ({
      pressed: !disabled && trackPressed && pressed,
      bindtap: handleTap,
      bindtouchstart: press,
      bindtouchend: reset,
      bindtouchcancel: reset,
      ...(mainThreadTap ? { "main-thread:bindtap": mainThreadTap } : {}),
      ...(mainThreadTouchStart ? { "main-thread:bindtouchstart": mainThreadTouchStart } : {}),
      ...(mainThreadTouchEnd ? { "main-thread:bindtouchend": mainThreadTouchEnd } : {}),
      ...(mainThreadTouchCancel ? { "main-thread:bindtouchcancel": mainThreadTouchCancel } : {}),
    }),
    [
      disabled,
      trackPressed,
      pressed,
      handleTap,
      press,
      reset,
      mainThreadTap,
      mainThreadTouchStart,
      mainThreadTouchEnd,
      mainThreadTouchCancel,
    ],
  );
}
