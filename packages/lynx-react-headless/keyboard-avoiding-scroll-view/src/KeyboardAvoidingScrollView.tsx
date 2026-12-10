import {
  forwardRef,
  type ForwardRefExoticComponent,
  type PropsWithoutRef,
  type ReactNode,
  type RefAttributes,
} from "@lynx-js/react";
import type { IntrinsicElements, NodesRef } from "@lynx-js/types";

import {
  KeyboardAvoidingScrollViewRootProvider,
  useKeyboardAvoidingScrollView,
  type UseKeyboardAvoidingScrollViewProps,
} from "./useKeyboardAvoidingScrollView.js";
import {
  useKeyboardAvoidingScrollViewContent,
  type UseKeyboardAvoidingScrollViewContentProps,
} from "./useKeyboardAvoidingScrollViewContent.js";
import { ScrollContainerContext } from "@seed-design/lynx-react-use-press-tap";
import { KeyboardAvoidingScrollViewProvider } from "./useKeyboardAvoidingScrollViewContext.js";
import {
  useKeyboardAvoidingScrollViewFooter,
  type UseKeyboardAvoidingScrollViewFooterProps,
} from "./useKeyboardAvoidingScrollViewFooter.js";

type ViewProps = IntrinsicElements["view"];
type ScrollViewProps = IntrinsicElements["scroll-view"];

export interface KeyboardAvoidingScrollViewRootProps
  extends
    Omit<UseKeyboardAvoidingScrollViewProps, "ref">,
    Omit<ViewProps, keyof UseKeyboardAvoidingScrollViewProps | "children"> {
  children?: ReactNode;
}

/**
 * @platform Lynx
 *
 * Unstyled native `<view>` that lays out Content and Footer vertically. Subscribes to keyboard
 * state and opens the Provider that descendant inputs register with. Place it in a fixed-height
 * area such as the screen body below the AppBar, with `KeyboardAvoidingScrollViewContent` and, if
 * needed, `KeyboardAvoidingScrollViewFooter` as children.
 *
 * - Do not combine with the input element's `avoid-keyboard` on Lynx 4.0 and later. The engine
 *   moves the LynxView itself, so avoidance overlaps.
 * - Horizontal scroll, nested scroll, keyboard toolbar height, and caret-level avoidance for large
 *   textareas are not supported.
 */
export const KeyboardAvoidingScrollViewRoot: ForwardRefExoticComponent<
  PropsWithoutRef<KeyboardAvoidingScrollViewRootProps> & RefAttributes<NodesRef>
> = forwardRef<NodesRef, KeyboardAvoidingScrollViewRootProps>((props, ref) => {
  const { children, style, bindlayoutchange, keyboardGap, scrollBehavior, ...nativeProps } = props;

  const { context, rootContext, rootProps } = useKeyboardAvoidingScrollView({
    ref,
    style,
    bindlayoutchange,
    keyboardGap,
    scrollBehavior,
  });

  // The repo tsconfig checks `<view>` as an SVG element and rejects a NodesRef ref, so spread it as
  // a record.
  const viewProps: Record<string, unknown> = rootProps;

  return (
    <KeyboardAvoidingScrollViewProvider value={context}>
      <KeyboardAvoidingScrollViewRootProvider value={rootContext}>
        <view {...viewProps} {...nativeProps}>
          {children}
        </view>
      </KeyboardAvoidingScrollViewRootProvider>
    </KeyboardAvoidingScrollViewProvider>
  );
});

KeyboardAvoidingScrollViewRoot.displayName = "KeyboardAvoidingScrollViewRoot";

export interface KeyboardAvoidingScrollViewContentProps
  extends
    Omit<UseKeyboardAvoidingScrollViewContentProps, "ref">,
    Omit<ScrollViewProps, keyof UseKeyboardAvoidingScrollViewContentProps | "children"> {
  children?: ReactNode;
}

/**
 * @platform Lynx
 *
 * Vertical native `<scroll-view>` that fills the remaining Root height. Adjusts the spacer rendered
 * as its last child and the scroll position to keep the focused input visible above the keyboard
 * and Footer.
 */
export const KeyboardAvoidingScrollViewContent: ForwardRefExoticComponent<
  PropsWithoutRef<KeyboardAvoidingScrollViewContentProps> & RefAttributes<NodesRef>
> = forwardRef<NodesRef, KeyboardAvoidingScrollViewContentProps>((props, ref) => {
  const {
    children,
    style,
    bindlayoutchange,
    bindscroll,
    bindscrollend,
    bindtouchstart,
    bindtouchend,
    bindtouchcancel,
    ...nativeProps
  } = props;

  const { scrollViewProps, spacerProps } = useKeyboardAvoidingScrollViewContent({
    ref,
    style,
    bindlayoutchange,
    bindscroll,
    bindscrollend,
    bindtouchstart,
    bindtouchend,
    bindtouchcancel,
  });

  // The repo tsconfig checks `<view>` as an SVG element and rejects a NodesRef ref, so spread it as
  // a record.
  const spacerViewProps: Record<string, unknown> = spacerProps;

  return (
    <scroll-view {...scrollViewProps} {...nativeProps}>
      <ScrollContainerContext.Provider value={true}>{children}</ScrollContainerContext.Provider>
      <view {...spacerViewProps} />
    </scroll-view>
  );
});

KeyboardAvoidingScrollViewContent.displayName = "KeyboardAvoidingScrollViewContent";

export interface KeyboardAvoidingScrollViewFooterProps
  extends
    Omit<UseKeyboardAvoidingScrollViewFooterProps, "ref">,
    Omit<ViewProps, keyof UseKeyboardAvoidingScrollViewFooterProps | "children"> {
  children?: ReactNode;
}

/**
 * @platform Lynx
 *
 * Native `<view>` placed below Content. Moves up by the height of the Root bottom covered by the
 * keyboard to sit right above it. Moves regardless of which input opened the keyboard, and inputs
 * inside the Footer do not scroll Content.
 */
export const KeyboardAvoidingScrollViewFooter: ForwardRefExoticComponent<
  PropsWithoutRef<KeyboardAvoidingScrollViewFooterProps> & RefAttributes<NodesRef>
> = forwardRef<NodesRef, KeyboardAvoidingScrollViewFooterProps>((props, ref) => {
  const { children, style, ...nativeProps } = props;

  const { context, footerProps } = useKeyboardAvoidingScrollViewFooter({
    ref,
    style,
  });

  // The repo tsconfig checks `<view>` as an SVG element and rejects a NodesRef ref, so spread it as
  // a record.
  const viewProps: Record<string, unknown> = footerProps;

  return (
    <KeyboardAvoidingScrollViewProvider value={context}>
      <view {...viewProps} {...nativeProps}>
        {children}
      </view>
    </KeyboardAvoidingScrollViewProvider>
  );
});

KeyboardAvoidingScrollViewFooter.displayName = "KeyboardAvoidingScrollViewFooter";
