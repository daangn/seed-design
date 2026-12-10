import type { GlobalEventEmitter } from "@lynx-js/types";

import { getKeyboardAvoidingPlatform, type RawKeyboardState } from "./native-driver.js";

/** @internal */
export type KeyboardEventListener = (state: RawKeyboardState) => void;

/** @internal */
export interface KeyboardEventSource {
  subscribe(listener: KeyboardEventListener): () => void;
  /**
   * Remaining time (ms) until the native detection started on the first subscription sends its
   * initial state. If 0, the state received on subscribe can be trusted as the first position.
   */
  getInitialStateDelay(): number;
}

type GetGlobalEventEmitter = () => GlobalEventEmitter;

/**
 * Lynx Android starts detection when the first `keyboardstatuschanged` listener is attached, and
 * sends initial state such as the height covered by the navigation bar on the first layout of the
 * detection window. iOS sends only when the keyboard changes.
 */
const ANDROID_INITIAL_STATE_WAIT_MS = 100;

/** @internal */
export function createKeyboardEventSource(
  getEmitter: GetGlobalEventEmitter,
  getInitialStateWait: () => number = () => 0,
): KeyboardEventSource {
  const subscriptions = new Set<{ listener: KeyboardEventListener }>();
  let emitter: GlobalEventEmitter | null = null;
  let detectionStartedAt: number | null = null;
  let currentState: RawKeyboardState = { visible: false, height: 0 };

  const handleNativeKeyboardEvent = (...args: unknown[]) => {
    "background only";

    const status = args[0];
    const height = args[1];

    currentState = {
      visible: status === "on",
      height:
        status === "on" && typeof height === "number" && Number.isFinite(height)
          ? Math.max(0, height)
          : 0,
    };

    for (const subscription of subscriptions) {
      subscription.listener(currentState);
    }
  };

  return {
    subscribe(listener) {
      "background only";

      const subscription = { listener };
      subscriptions.add(subscription);

      if (emitter === null) {
        try {
          const nextEmitter = getEmitter();
          nextEmitter.addListener("keyboardstatuschanged", handleNativeKeyboardEvent);
          emitter = nextEmitter;
          detectionStartedAt = Date.now();
        } catch {
          // On hosts without GlobalEventEmitter, fail soft with the default closed state.
        }
      }

      listener(currentState);

      let subscribed = true;

      return () => {
        "background only";

        if (!subscribed) return;
        subscribed = false;
        subscriptions.delete(subscription);

        // Lynx keyboard detection is not ref-counted per listener. Keep a single native listener
        // for the module lifetime so it does not interfere with other subscribers and keeps the
        // latest state.
      };
    },
    getInitialStateDelay() {
      "background only";

      if (detectionStartedAt === null) return 0;
      return Math.max(0, detectionStartedAt + getInitialStateWait() - Date.now());
    },
  };
}

/** @internal */
export const lynxKeyboardEventSource = createKeyboardEventSource(
  () => {
    "background only";

    return lynx.getJSModule("GlobalEventEmitter");
  },
  () => {
    "background only";

    return getKeyboardAvoidingPlatform() === "Android" ? ANDROID_INITIAL_STATE_WAIT_MS : 0;
  },
);
