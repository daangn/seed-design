import {
  forwardRef,
  type ReactNode,
  type ForwardRefExoticComponent,
  type PropsWithoutRef,
  type RefAttributes,
  type Ref,
} from "@lynx-js/react";
import type { CSSProperties, IntrinsicElements, MainThread, NodesRef } from "@lynx-js/types";
import {
  usePullToRefresh,
  type PullToRefreshIndicatorRenderProps,
  type UsePullToRefreshProps,
} from "./usePullToRefresh";
import { ScrollContainerContext } from "@seed-design/lynx-react-use-press-tap";
import { PullToRefreshProvider, usePullToRefreshContext } from "./usePullToRefreshContext";

type ViewProps = IntrinsicElements["view"];
type ScrollProps = IntrinsicElements["scroll-view"];
type ListProps = IntrinsicElements["list"];
type ScrollViewScrollEvent = Parameters<NonNullable<ScrollProps["bindscroll"]>>[0];
type ListScrollEvent = Parameters<NonNullable<ListProps["bindscroll"]>>[0];
type ListScrollToUpperEvent = Parameters<NonNullable<ListProps["bindscrolltoupper"]>>[0];

/**
 * @platform Lynx Root is the clip container and Content is the vertical scroll host. asChild is not
 * supported.
 */
export interface PullToRefreshRootProps
  extends UsePullToRefreshProps, Omit<ViewProps, keyof UsePullToRefreshProps | "ref" | "children"> {
  children?: ReactNode;
}

/**
 * @platform Lynx Height comes from children and style; the measured layout height determines the
 * pull position.
 */
export interface PullToRefreshIndicatorProps extends Omit<ViewProps, "ref" | "children"> {
  children: (props: PullToRefreshIndicatorRenderProps) => ReactNode;
}

/**
 * @platform Lynx Only Content is used as the scroll host; nested scrollers are not detected.
 * Native bounces default to false, which also disables the bounce at the iOS bottom edge. User
 * native props can override this.
 * If native scrolling leaves the boundary during a pull, it is reset to 0 immediately without
 * changing the enable-scroll setting.
 */
export interface PullToRefreshContentProps extends Omit<ScrollProps, "ref" | "children"> {
  children?: ReactNode;
  /**
   * Composed with the internal MT scroll handler. Declared here because the installed Lynx types
   * lack this native key.
   */
  "main-thread:bindscroll"?: (event: ScrollViewScrollEvent) => void;
}

/**
 * @platform Lynx Uses a vertical `<list>` as the scroll host instead of Content. Compose children
 * from `<list-item>`.
 * `custom-list-name` defaults to `"list-container"`. The default iOS list implementation does not
 * wire the gesture intercept that captures the pull into native scrolling, so the list may scroll
 * along during a pull. User native props can override this.
 * Native bounces default to false, which also disables the bounce at the iOS bottom edge.
 * If native scrolling leaves the boundary during a pull, `scrollToPosition` returns it to the first
 * item.
 * The at-top check follows `scrollTop` from scroll events and is backed up by scrolltoupper events.
 * List scroll events are throttled, so the last event that reached the top can be dropped. If both
 * events arrive late, a pull right after a fast scroll to the top may be rejected.
 */
export interface PullToRefreshListContentProps extends Omit<ListProps, "ref" | "children"> {
  children?: ReactNode;
  /**
   * List implementation name. Declared here because the installed Lynx types lack this native key.
   * @default "list-container"
   */
  "custom-list-name"?: string;
  /**
   * Composed with the internal MT scroll handler. Declared here because the installed Lynx types
   * lack this native key.
   */
  "main-thread:bindscroll"?: (event: ListScrollEvent) => void;
  /** Composed with the internal MT at-top handler. */
  "main-thread:bindscrolltoupper"?: (event: ListScrollToUpperEvent) => void;
}

function geometry(style: ViewProps["style"], defaults: CSSProperties): CSSProperties | string {
  if (typeof style === "string") {
    return `${Object.entries(defaults)
      .map(
        ([key, value]) =>
          `${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}:${value}`,
      )
      .join(";")};${style}`;
  }

  return { ...defaults, ...style };
}

function composeMainThreadHandlers<Args extends unknown[]>(
  internal: (...args: Args) => void,
  user: ((...args: Args) => void) | null | undefined,
): (...args: Args) => void {
  if (!user) return internal;

  return (...args) => {
    "main thread";
    user(...args);
    internal(...args);
  };
}

function assignMainThreadRef(ref: Ref<MainThread.Element>, node: MainThread.Element | null) {
  "main thread";
  if (typeof ref === "function") return ref(node);
  if (ref) ref.current = node;
}

function composeMainThreadRefs(
  internal: Ref<MainThread.Element>,
  user: ViewProps["main-thread:ref"],
): Ref<MainThread.Element> {
  if (!user) return internal;

  return (node) => {
    "main thread";
    const internalCleanup = assignMainThreadRef(internal, node);
    const userCleanup = assignMainThreadRef(user, node);

    return () => {
      if (typeof internalCleanup === "function") internalCleanup();
      else assignMainThreadRef(internal, null);

      if (typeof userCleanup === "function") userCleanup();
      else assignMainThreadRef(user, null);
    };
  };
}

export const PullToRefreshRoot: ForwardRefExoticComponent<
  PropsWithoutRef<PullToRefreshRootProps> & RefAttributes<NodesRef>
> = forwardRef<NodesRef, PullToRefreshRootProps>((props, ref) => {
  const {
    children,
    style,
    "main-thread:capture-bindtouchstart": userResetContact,
    threshold,
    displacementMultiplier,
    disabled,
    onPtrPullStart,
    onPtrPullMove,
    onPtrPullEnd,
    onPtrReady,
    onPtrRefresh,
    ...nativeProps
  } = props;

  const api = usePullToRefresh({
    threshold,
    displacementMultiplier,
    disabled,
    onPtrPullStart,
    onPtrPullMove,
    onPtrPullEnd,
    onPtrReady,
    onPtrRefresh,
  });

  const rootProps: Record<string, unknown> = {
    style: geometry(style, { position: "relative", overflow: "hidden" }),
    ...nativeProps,
    ...(ref ? { ref } : {}),
    "main-thread:capture-bindtouchstart": composeMainThreadHandlers<
      Parameters<NonNullable<ViewProps["main-thread:capture-bindtouchstart"]>>
    >(api.resetContact, userResetContact),
  };

  return (
    <PullToRefreshProvider value={api}>
      <view {...rootProps}>{children}</view>
    </PullToRefreshProvider>
  );
});

PullToRefreshRoot.displayName = "PullToRefreshRoot";

export const PullToRefreshIndicator: ForwardRefExoticComponent<
  PropsWithoutRef<PullToRefreshIndicatorProps> & RefAttributes<NodesRef>
> = forwardRef<NodesRef, PullToRefreshIndicatorProps>((props, ref) => {
  const {
    children,
    style,
    "main-thread:ref": userMainThreadRef,
    "main-thread:bindlayoutchange": userLayoutChange,
    ...nativeProps
  } = props;

  const { state, threshold, indicatorRef, handleIndicatorLayout, mainThreadProgress } =
    usePullToRefreshContext();

  const indicatorProps: Record<string, unknown> = {
    "event-through": true,
    "accessibility-elements-hidden": true,
    style: geometry(style, {
      position: "absolute",
      top: "0px",
      left: "0px",
      right: "0px",
      transform: `translateY(${-threshold}px)`,
      opacity: 0,
    }),
    ...nativeProps,
    ...(ref ? { ref } : {}),
    "main-thread:ref": composeMainThreadRefs(indicatorRef, userMainThreadRef),
    "main-thread:bindlayoutchange": composeMainThreadHandlers(
      handleIndicatorLayout,
      userLayoutChange,
    ),
  };

  return (
    <view {...indicatorProps}>
      {children({
        minValue: 0,
        maxValue: 100,
        value: state === "loading" ? undefined : 0,
        mainThreadProgress,
      })}
    </view>
  );
});

PullToRefreshIndicator.displayName = "PullToRefreshIndicator";

export const PullToRefreshContent: ForwardRefExoticComponent<
  PropsWithoutRef<PullToRefreshContentProps> & RefAttributes<NodesRef>
> = forwardRef<NodesRef, PullToRefreshContentProps>((props, ref) => {
  const {
    children,
    style,
    "main-thread:ref": userMainThreadRef,
    "main-thread:bindscroll": userScroll,
    ...nativeProps
  } = props;

  const { gesture, contentRef, handleScroll } = usePullToRefreshContext();

  const contentProps: Record<string, unknown> = {
    style,
    "scroll-orientation": "vertical",
    bounces: false,
    "enable-scroll": true,
    "main-thread:gesture": gesture,
    ...nativeProps,
    ...(ref ? { ref } : {}),
    "main-thread:ref": composeMainThreadRefs(contentRef, userMainThreadRef),
    "main-thread:bindscroll": composeMainThreadHandlers(handleScroll, userScroll),
  };

  return (
    <scroll-view {...contentProps}>
      <ScrollContainerContext.Provider value={true}>{children}</ScrollContainerContext.Provider>
    </scroll-view>
  );
});

PullToRefreshContent.displayName = "PullToRefreshContent";

export const PullToRefreshListContent: ForwardRefExoticComponent<
  PropsWithoutRef<PullToRefreshListContentProps> & RefAttributes<NodesRef>
> = forwardRef<NodesRef, PullToRefreshListContentProps>((props, ref) => {
  const {
    children,
    style,
    "main-thread:ref": userMainThreadRef,
    "main-thread:bindscroll": userScroll,
    "main-thread:bindscrolltoupper": userScrollToUpper,
    ...nativeProps
  } = props;

  const { gesture, contentRef, handleListScroll } = usePullToRefreshContext();

  const contentProps: Record<string, unknown> = {
    // Attaching a transform for the first time later recomputes the list layout and fires
    // layoutcomplete once more.
    style: geometry(style, { transform: "translateY(0px)" }),
    "custom-list-name": "list-container",
    "scroll-orientation": "vertical",
    bounces: false,
    "enable-scroll": true,
    "main-thread:gesture": gesture,
    ...nativeProps,
    ...(ref ? { ref } : {}),
    "main-thread:ref": composeMainThreadRefs(contentRef, userMainThreadRef),
    "main-thread:bindscroll": composeMainThreadHandlers(handleListScroll, userScroll),
    // Throttled scroll events can drop the last value that reached the top, so scrolltoupper backs
    // it up.
    "main-thread:bindscrolltoupper": composeMainThreadHandlers(handleListScroll, userScrollToUpper),
  };

  return (
    <list {...contentProps}>
      <ScrollContainerContext.Provider value={true}>{children}</ScrollContainerContext.Provider>
    </list>
  );
});

PullToRefreshListContent.displayName = "PullToRefreshListContent";
