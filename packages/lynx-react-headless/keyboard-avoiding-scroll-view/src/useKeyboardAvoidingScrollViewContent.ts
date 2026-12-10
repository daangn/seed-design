import { useCallback, useMemo, useRef, type Ref } from "@lynx-js/react";
import type { IntrinsicElements, NodesRef } from "@lynx-js/types";

import { mergeStyle } from "./mergeStyle.js";
import { useComposedNodeRef } from "./useComposedNodeRef.js";
import { useKeyboardAvoidingScrollViewRootContext } from "./useKeyboardAvoidingScrollView.js";

type ScrollViewProps = IntrinsicElements["scroll-view"];
type LayoutChangeHandler = NonNullable<ScrollViewProps["bindlayoutchange"]>;
type ScrollHandler = NonNullable<ScrollViewProps["bindscroll"]>;
type ScrollEndHandler = NonNullable<ScrollViewProps["bindscrollend"]>;
type TouchStartHandler = NonNullable<ScrollViewProps["bindtouchstart"]>;
type TouchEndHandler = NonNullable<ScrollViewProps["bindtouchend"]>;
type TouchCancelHandler = NonNullable<ScrollViewProps["bindtouchcancel"]>;

export interface UseKeyboardAvoidingScrollViewContentProps extends Pick<
  ScrollViewProps,
  "bindscroll" | "bindtouchend" | "bindtouchcancel"
> {
  /** Ref to connect to the `<scroll-view>`. */
  ref?: Ref<NodesRef>;
  /**
   * Style of the `<scroll-view>`. User values take precedence over the default flex values that
   * fill the remaining Root height.
   */
  style?: ScrollViewProps["style"];
  /** Calls the user handler and schedules recomputation of the avoidance position. */
  bindlayoutchange?: ScrollViewProps["bindlayoutchange"];
  /** Calls the user handler and resumes auto avoidance paused during user scroll. */
  bindscrollend?: ScrollViewProps["bindscrollend"];
  /** Calls the user handler and pauses auto avoidance. */
  bindtouchstart?: ScrollViewProps["bindtouchstart"];
}

export interface UseKeyboardAvoidingScrollViewContentReturn {
  /**
   * Default props of the `<scroll-view>`. Vertical by default, changeable via user native props.
   */
  scrollViewProps: Required<
    Pick<
      ScrollViewProps,
      | "bindlayoutchange"
      | "bindscroll"
      | "bindscrollend"
      | "bindtouchstart"
      | "bindtouchend"
      | "bindtouchcancel"
    >
  > & {
    ref: Ref<NodesRef>;
    style: NonNullable<ScrollViewProps["style"]>;
    "scroll-orientation": "vertical";
    flatten: false;
  };
  /**
   * Spread onto the last child `<view>` of the scroll-view. Its height grows while the keyboard is
   * open.
   */
  spacerProps: {
    ref: Ref<NodesRef>;
    "accessibility-elements-hidden": true;
    flatten: false;
  };
}

/**
 * Connects a vertical `<scroll-view>` to the nearest Root's avoidance engine. Fills the remaining
 * Root height and pauses auto avoidance during user scroll.
 */
export function useKeyboardAvoidingScrollViewContent(
  props: UseKeyboardAvoidingScrollViewContentProps = {},
): UseKeyboardAvoidingScrollViewContentReturn {
  const {
    ref: forwardedRef,
    style,
    bindlayoutchange: userBindLayoutChange,
    bindscroll: userBindScroll,
    bindscrollend: userBindScrollEnd,
    bindtouchstart: userBindTouchStart,
    bindtouchend: userBindTouchEnd,
    bindtouchcancel: userBindTouchCancel,
  } = props;

  const { engine, scrollRef, spacerRef } = useKeyboardAvoidingScrollViewRootContext(
    "KeyboardAvoidingScrollViewContent",
  );

  const touchActiveRef = useRef(false);
  const didScrollDuringTouchRef = useRef(false);
  const ref = useComposedNodeRef(scrollRef, forwardedRef);

  const handleLayoutChange = useCallback<LayoutChangeHandler>(
    (...args) => {
      "background only";

      userBindLayoutChange?.(...args);
      engine.viewportChanged();
    },
    [engine, userBindLayoutChange],
  );

  const handleTouchStart = useCallback<TouchStartHandler>(
    (...args) => {
      "background only";

      userBindTouchStart?.(...args);
      touchActiveRef.current = true;
      didScrollDuringTouchRef.current = false;
      engine.userScrollStarted();
    },
    [engine, userBindTouchStart],
  );

  const handleScroll = useCallback<ScrollHandler>(
    (...args) => {
      "background only";
      userBindScroll?.(...args);

      if (touchActiveRef.current) {
        didScrollDuringTouchRef.current = true;
      }
    },
    [userBindScroll],
  );

  const handleTouchEnd = useCallback<TouchEndHandler>(
    (...args) => {
      "background only";

      userBindTouchEnd?.(...args);
      touchActiveRef.current = false;

      if (!didScrollDuringTouchRef.current) {
        engine.userScrollEnded();
      }
    },
    [engine, userBindTouchEnd],
  );

  const handleTouchCancel = useCallback<TouchCancelHandler>(
    (...args) => {
      "background only";

      userBindTouchCancel?.(...args);
      touchActiveRef.current = false;
      didScrollDuringTouchRef.current = false;
      engine.userScrollEnded();
    },
    [engine, userBindTouchCancel],
  );

  const handleScrollEnd = useCallback<ScrollEndHandler>(
    (...args) => {
      "background only";

      userBindScrollEnd?.(...args);
      touchActiveRef.current = false;
      didScrollDuringTouchRef.current = false;
      engine.userScrollEnded();
    },
    [engine, userBindScrollEnd],
  );

  const scrollViewStyle = useMemo(
    () => mergeStyle({ flexGrow: 1, flexShrink: 1, flexBasis: "0px", minHeight: "0px" }, style),
    [style],
  );

  return useMemo<UseKeyboardAvoidingScrollViewContentReturn>(
    () => ({
      scrollViewProps: {
        ref,
        style: scrollViewStyle,
        bindlayoutchange: handleLayoutChange,
        bindscroll: handleScroll,
        bindscrollend: handleScrollEnd,
        bindtouchstart: handleTouchStart,
        bindtouchend: handleTouchEnd,
        bindtouchcancel: handleTouchCancel,
        "scroll-orientation": "vertical",
        flatten: false,
      },
      spacerProps: {
        ref: spacerRef,
        "accessibility-elements-hidden": true,
        flatten: false,
      },
    }),
    [
      ref,
      scrollViewStyle,
      spacerRef,
      handleLayoutChange,
      handleScroll,
      handleScrollEnd,
      handleTouchStart,
      handleTouchEnd,
      handleTouchCancel,
    ],
  );
}
