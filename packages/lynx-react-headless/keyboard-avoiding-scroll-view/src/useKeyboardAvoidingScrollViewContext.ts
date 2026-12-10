import { createContext, useContext, type Provider } from "@lynx-js/react";
import type { KeyboardAvoidanceRegistration } from "./useKeyboardAvoidingScrollView.js";

/**
 * Actions a standalone native input uses to report its avoidance target to
 * `KeyboardAvoidingScrollView`. If `owner` is not the current active input, `blur`·`layoutChanged`
 * are ignored.
 */
export interface UseKeyboardAvoidingScrollViewContext {
  /** Call from the input's `bindfocus`. If another input is active, takes over from it. */
  focus(registration: KeyboardAvoidanceRegistration): void;
  /**
   * Call from the input's `bindblur`. If another input is focused within 30ms, hands over while
   * keeping avoidance.
   */
  blur(owner: object): void;
  /**
   * Call when the active input's size changes, such as an autoresize textarea, to recompute the
   * avoidance position.
   */
  layoutChanged(owner: object): void;
  /**
   * Call when the input unmounts. Pending measurement results for that input are not applied to
   * scrolling.
   */
  unregister(owner: object): void;
}

const KeyboardAvoidingScrollViewContext =
  createContext<UseKeyboardAvoidingScrollViewContext | null>(null);

export const KeyboardAvoidingScrollViewProvider: Provider<UseKeyboardAvoidingScrollViewContext | null> =
  KeyboardAvoidingScrollViewContext.Provider;

/**
 * Reads the registration actions of the nearest `KeyboardAvoidingScrollViewRoot` or
 * `KeyboardAvoidingScrollViewFooter`. Inputs registered inside the Footer move above the keyboard
 * with the Footer, so they do not scroll Content. With `strict: false`, returns `null` outside a
 * Provider, for inputs that may be used without a scroll area.
 */
export function useKeyboardAvoidingScrollViewContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false
  ? UseKeyboardAvoidingScrollViewContext | null
  : UseKeyboardAvoidingScrollViewContext {
  const context = useContext(KeyboardAvoidingScrollViewContext);

  if (!context && strict) {
    throw new Error(
      "useKeyboardAvoidingScrollViewContext must be used within a KeyboardAvoidingScrollViewRoot",
    );
  }

  return context as UseKeyboardAvoidingScrollViewContext;
}
