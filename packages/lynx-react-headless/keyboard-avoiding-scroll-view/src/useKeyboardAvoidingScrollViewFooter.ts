import { useEffect, useMemo, type Ref } from "@lynx-js/react";
import type { IntrinsicElements, NodesRef } from "@lynx-js/types";

import { mergeStyle } from "./mergeStyle.js";
import { KEYBOARD_CLOSE_TIMING } from "./motion.js";
import { useKeyboardAvoidingScrollViewRootContext } from "./useKeyboardAvoidingScrollView.js";
import type { UseKeyboardAvoidingScrollViewContext } from "./useKeyboardAvoidingScrollViewContext.js";

/**
 * The keyboard moves fast at first and slowly settles at the end. A curve of the same shape keeps
 * the Footer from being covered by the keyboard while it opens. On the iOS 26.5 simulator, 0.25s
 * ease-out covered the button for about 118ms; this value kept it under one frame.
 */
const FOOTER_TRANSITION = "transform 0.4s cubic-bezier(0.1, 0.9, 0.2, 1)";
/** When the keyboard closes and it returns to place, it moves down on the same curve as Content. */
const FOOTER_CLOSE_TRANSITION = `transform ${KEYBOARD_CLOSE_TIMING}`;
/**
 * Used while placing the first position. The `transition` key must stay so it later switches to the
 * default or `style.transition`.
 */
const INSTANT_TRANSITION = "transform 0s";

export interface UseKeyboardAvoidingScrollViewFooterProps {
  /** Footer `<view>`에 연결할 ref입니다. */
  ref?: Ref<NodesRef>;
  /**
   * Footer `<view>`의 style입니다. 사용자 값은 이동·숨김·flex·transition 기본값보다 우선합니다.
   * 기본 `transition`은 키보드 애니메이션에 맞춘 `transform` 전환이며 첫 배치 때는 전환을 끕니다.
   * inline style이므로 `className`의 `transition`은 기본값보다 우선하지 않습니다.
   */
  style?: IntrinsicElements["view"]["style"];
}

/** @internal */
export interface UseKeyboardAvoidingScrollViewFooterReturn {
  /**
   * Provider value used by inputs inside the Footer to register. These inputs do not scroll
   * Content.
   */
  context: UseKeyboardAvoidingScrollViewContext;
  /** Default props of the Footer `<view>`. User native props take precedence over the defaults. */
  footerProps: {
    ref?: Ref<NodesRef>;
    style: NonNullable<IntrinsicElements["view"]["style"]>;
    flatten: false;
  };
}

/**
 * Registers the Footer with the nearest Root and returns props that move the Footer up by the
 * height of the Root bottom covered by the keyboard.
 * @internal
 */
export function useKeyboardAvoidingScrollViewFooter(
  props: UseKeyboardAvoidingScrollViewFooterProps = {},
): UseKeyboardAvoidingScrollViewFooterReturn {
  const { ref, style } = props;

  const { footerOffset, footerPlaced, footerTransitionEnabled, footerContext, registerFooter } =
    useKeyboardAvoidingScrollViewRootContext("KeyboardAvoidingScrollViewFooter");

  useEffect(() => registerFooter(), [registerFooter]);

  // The default transform interpolates between 0 and the moved position using the same translateY
  // form.
  const footerStyle = useMemo(
    () =>
      mergeStyle(
        {
          transition: !footerTransitionEnabled
            ? INSTANT_TRANSITION
            : footerOffset === 0
              ? FOOTER_CLOSE_TRANSITION
              : FOOTER_TRANSITION,
          // The first frame renders before the keyboard state and Root position are measured, so
          // keep it hidden until it settles.
          ...(footerPlaced ? {} : { opacity: 0 }),
          flexShrink: 0,
          transform: `translateY(${-footerOffset}px)`,
        },
        style,
      ),
    [style, footerOffset, footerPlaced, footerTransitionEnabled],
  );

  return useMemo<UseKeyboardAvoidingScrollViewFooterReturn>(
    () => ({
      context: footerContext,
      footerProps: {
        ...(ref ? { ref } : {}),
        style: footerStyle,
        flatten: false,
      },
    }),
    [footerContext, ref, footerStyle],
  );
}
