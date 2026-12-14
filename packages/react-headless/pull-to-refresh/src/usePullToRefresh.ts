import { useCallbackRef } from "@radix-ui/react-use-callback-ref";
import { dataAttr, elementProps } from "@seed-design/dom-utils";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  createPullSession,
  pullIndicatorValue,
  pullToRefreshPrimitive,
  stepPull,
  type PullConfig,
  type PullInput,
  type PullToRefreshSlotState,
} from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import {
  getClientY,
  isLeftPress,
  touchCancel,
  touchEnd,
  touchMove,
  touchStart,
} from "./normalize-event";
import { Store } from "./store";
import { findScroller, isPullPrevented } from "./dom";

const stateAttrs = (state: PullToRefreshSlotState) => ({
  "data-ptr-state": state.phase,
  "data-ptr-dragging": dataAttr(state.dragging),
});

const pullToRefreshParts = /*#__PURE__*/ (() =>
  createReactParts(pullToRefreshPrimitive, {
    root: { attrs: stateAttrs },
    indicator: { attrs: stateAttrs },
    content: { attrs: stateAttrs },
  }))();

interface UsePullToRefreshStateProps {
  /**
   * The threshold value to trigger the refresh. (px)
   * @default 88
   */
  threshold?: number;

  /**
   * The multiplier to calculate displacement from the touch movement.
   * @default 0.75
   */
  displacementMultiplier?: number;

  /**
   * Callback when the pull-to-refresh has started to pull.
   */
  onPtrPullStart?: (ctx: PullToRefreshContext) => void;

  /**
   * Callback when the pull-to-refresh is moving during the pull.
   */
  onPtrPullMove?: (ctx: PullToRefreshContext) => void;

  /**
   * Callback when the pull-to-refresh is released.
   * It does not matter if it is ready or not. If you want to handle the refresh, use `onPtrRefresh`.
   *
   * The context depends on how the pull ended. Releasing the pointer reports the
   * final coordinates, while a pull aborted by `touchcancel`/`pointercancel` or by
   * `disabled` flipping on reports the already reset context (`y: -1`,
   * `displacement: 0`), so an interrupted pull never surfaces a stale displacement.
   */
  onPtrPullEnd?: (ctx: PullToRefreshContext) => void;

  /**
   * Callback when the pull-to-refresh is pulled over the threshold.
   */
  onPtrReady?: () => void;

  /**
   * Callback when the pull-to-refresh is released after ready.
   */
  onPtrRefresh?: () => Promise<void>;

  /**
   * Whether to disable the pull-to-refresh.
   * @default false
   */
  disabled?: boolean;
}

interface PullToRefreshContext {
  y0: number;

  y: number;

  displacement: number;

  displacementRatio: number;
}

export type PullToRefreshState = "idle" | "pulling" | "ready" | "loading";

function usePullToRefreshState(props: UsePullToRefreshStateProps) {
  const threshold = props.threshold ?? 88;
  const displacementMultiplier = props.displacementMultiplier ?? 0.75;
  const disabled = props.disabled ?? false;

  const [session] = useState(createPullSession);
  // We use useSyncExternalStore to only re-render indicator area on drag
  const [contextStore] = useState(() => new Store<PullToRefreshContext>(session.context));
  const renderedRef = useRef<PullToRefreshContext>(session.context);

  const root = pullToRefreshParts.useRoot({ disabled });
  const { api } = root;
  const rootRef = useRef<HTMLDivElement | null>(null);

  /** The element that absorbs vertical scrolling for the current contact. */
  const scrollerRef = useRef<Element | null>(null);

  const onPtrPullStart = useCallbackRef(props.onPtrPullStart);
  const onPtrPullMove = useCallbackRef(props.onPtrPullMove);
  const onPtrPullEnd = useCallbackRef(props.onPtrPullEnd);
  const onPtrReady = useCallbackRef(props.onPtrReady);
  const onPtrRefresh = useCallbackRef(props.onPtrRefresh);
  const isPtrRefreshProvided = !!props.onPtrRefresh;

  const config = useMemo<PullConfig>(
    () => ({
      threshold,
      displacementMultiplier,
      indicatorSize: 0,
      disabled,
      hasRefresh: isPtrRefreshProvided,
    }),
    [threshold, displacementMultiplier, disabled, isPtrRefreshProvided],
  );

  const renderContext = (context: PullToRefreshContext) => {
    if (renderedRef.current === context) return;
    renderedRef.current = context;
    contextStore.setState(context);
    rootRef.current?.style.setProperty("--ptr-displacement", `${context.displacement}px`);
  };

  // Callbacks see the context they report already rendered, except a release that
  // reports its final coordinates before the reset renders. `config` is passed in so
  // events read the committed props rather than `useCallbackRef`'s effect-updated copy.
  const step: (config: PullConfig, input: PullInput) => void = useCallbackRef(
    (config: PullConfig, input: PullInput) => {
      for (const effect of stepPull(session, config, input)) {
        switch (effect.type) {
          case "start":
            renderContext(effect.context);
            onPtrPullStart(contextStore.getState());
            break;
          case "move":
            renderContext(effect.context);
            onPtrPullMove(contextStore.getState());
            break;
          case "end":
            renderContext(effect.context);
            onPtrPullEnd(contextStore.getState());
            break;
          case "ready":
            onPtrReady();
            break;
          case "state":
            api.syncPhase(effect.state);
            break;
          case "render":
            renderContext(session.context);
            break;
          case "refresh": {
            // Settle on rejection too. `end` and `cancel` both no-op while loading, so
            // an unhandled rejection would leave the state stuck at `loading` forever.
            const settle = () => step(config, { type: "settle" });
            onPtrRefresh().then(settle, settle);
            break;
          }
        }
      }
    },
  );

  const startEvent = useCallback(
    (origin: { y: number; scroller: Element }) => {
      scrollerRef.current = origin.scroller;
      step(config, { type: "begin", x: 0, y: origin.y, touchmove: false });
    },
    [config, step],
  );

  const moveEvent = useCallback(
    ({ y }: { y: number }) => {
      const scroller = scrollerRef.current;

      if (session.state === "idle" && session.origin !== null && scroller) {
        step(config, { type: "scroll", scrollTop: scroller.scrollTop });
      }

      step(config, { type: "drag", y });
    },
    [config, session, step],
  );

  const endEvent = useCallback(() => step(config, { type: "end" }), [config, step]);

  const cancelEvent = useCallback(() => step(config, { type: "cancel" }), [config, step]);

  const events = {
    start: startEvent,
    move: moveEvent,
    end: endEvent,
    cancel: cancelEvent,
  };

  useEffect(() => {
    if (disabled) cancelEvent();
  }, [disabled, cancelEvent]);

  return {
    root,
    threshold,
    refs: { root: rootRef },
    events,
    contextStore,
  };
}

export interface UsePullToRefreshProps extends UsePullToRefreshStateProps {}

export interface PullToRefreshIndicatorRenderProps {
  minValue: number;
  maxValue: number;
  value: number | undefined;
}

export type UsePullToRefreshReturn = ReturnType<typeof usePullToRefresh>;

export function usePullToRefresh(props: UsePullToRefreshProps) {
  const { root, threshold, refs, events, contextStore } = usePullToRefreshState(props);
  const rootPart = pullToRefreshParts.getPart("root", root);
  const indicatorPart = pullToRefreshParts.getPart("indicator", root);
  const contentPart = pullToRefreshParts.getPart("content", root);
  const state: PullToRefreshState = rootPart.state.phase;
  const stateProps = rootPart.props as ReturnType<typeof elementProps>;

  return {
    state,

    refs,
    stateProps,
    rootProps: elementProps({
      ...stateProps,
      [touchStart]: (e: React.TouchEvent | React.PointerEvent) => {
        if (e.defaultPrevented) return;
        if (!isLeftPress(e)) return;
        if (!(e.target instanceof HTMLElement)) return;
        if (isPullPrevented(e.target)) return;

        events.start({
          y: getClientY(e),
          scroller: findScroller(e.target, e.currentTarget),
        });
      },
      [touchMove]: (e: React.TouchEvent | React.PointerEvent) => {
        if (e.defaultPrevented) return;
        if (!isLeftPress(e)) return;
        if (e.target instanceof HTMLElement && isPullPrevented(e.target)) return;

        events.move({ y: getClientY(e) });
      },
      [touchEnd]: () => {
        events.end();
      },
      [touchCancel]: () => {
        events.cancel();
      },
      style: {
        overscrollBehaviorY: "none",
        overflowY: "auto",
      },
    }),
    indicatorProps: elementProps({
      ...indicatorPart.props,
      style: {
        pointerEvents: "none",
        touchAction: "none",
        position: "relative",
        top: 0,
        left: 0,
        width: "100%",
        height: `var(--ptr-size, ${threshold}px)`,
        marginBottom: `calc(var(--ptr-size, ${threshold}px) * -1)`,
      },
    }),
    getIndicatorRenderProps: () => {
      // oxlint-disable-next-line react/rules-of-hooks -- Public getter method invoked during indicator render to isolate store subscriptions.
      const ctx = useSyncExternalStore(
        (listener) => contextStore.subscribe(listener),
        () => contextStore.getState(),
        () => contextStore.getState(),
      );

      return {
        minValue: 0,
        maxValue: 100,
        value: pullIndicatorValue(state, ctx.displacementRatio),
        style: {
          opacity: ctx.displacementRatio,
        },
      };
    },
    contentProps: elementProps({
      ...contentPart.props,
      style: {
        transform: state === "idle" ? undefined : "translateY(var(--ptr-displacement, 0))",
        transition: contentPart.state.dragging
          ? "none"
          : "transform var(--ptr-transition-duration, 0.3s)",
      },
    }),
  };
}
