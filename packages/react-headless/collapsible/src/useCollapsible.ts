import { useLayoutEffect } from "@radix-ui/react-use-layout-effect";
import { dataAttr, elementProps } from "@seed-design/dom-utils";
import {
  collapsiblePrimitive,
  createPresence,
  type CollapsibleSlotState,
  type Schedule,
} from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import {
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import * as dom from "./dom";

type SetStateFn<T> = Dispatch<SetStateAction<T>>;

// Extra wait past the computed height transition before forcing the exit to settle, so a late
// `transitionend` still wins and the fallback never cuts the animation short.
const EXIT_FALLBACK_BUFFER_MS = 50;

const scheduleTimeout: Schedule = (callback, ms) => {
  const timer = setTimeout(callback, ms);
  return () => clearTimeout(timer);
};

const reactCollapsiblePrimitive = collapsiblePrimitive
  .extend("react-collapsible")
  .use(createPresence("open", { schedule: scheduleTimeout }))
  .define({
    api: ({ presence }) => ({
      settle: presence.settle,
      scheduleExitFallback: presence.scheduleExitFallback,
    }),
  });

const stateAttrs = (state: CollapsibleSlotState) =>
  elementProps({
    "data-collapsible": "",
    "data-open": dataAttr(state.open),
    "data-disabled": dataAttr(state.disabled),
  });

const collapsibleParts = /*#__PURE__*/ (() =>
  createReactParts(reactCollapsiblePrimitive, {
    root: { attrs: stateAttrs },
    trigger: {
      attrs: (state, { api }) =>
        elementProps({
          "aria-expanded": state.open,
          onClick: (event) => {
            if (event.defaultPrevented) return;

            api.toggle();
          },
        }),
    },
    content: { attrs: stateAttrs },
  }))();

export interface UseCollapsibleStateProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export interface UseCollapsibleProps extends UseCollapsibleStateProps {
  disabled?: boolean;
}

export type UseCollapsibleReturn = ReturnType<typeof useCollapsible>;

export function useCollapsible(props: UseCollapsibleProps) {
  const { disabled } = props;

  const options = useMemo(
    () => ({
      open: props.open,
      defaultOpen: props.defaultOpen,
      onOpenChange: props.onOpenChange,
      disabled,
    }),
    [props.open, props.defaultOpen, props.onOpenChange, disabled],
  );

  const { state, api, instance } = collapsibleParts.useRoot(options);

  const { open, mounted, openEpoch, phase } = state;

  const setOpen = useCallback<SetStateFn<boolean>>(
    (next) => {
      api.setOpen(typeof next === "function" ? next(instance.get().open) : next);
    },
    [api, instance],
  );

  const id = useId();
  const contentId = dom.getContentId(id);

  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | undefined>(undefined);

  const hidden = !mounted;

  useLayoutEffect(() => {
    if (!contentRef.current) return;

    const updateHeight = () => {
      if (!contentRef.current) return;
      // An ancestor with `display: none` measures 0. Closed content is `hidden` and never rendered, so
      // a recorded 0 would become the start of the next opening transition. Skipping leaves the
      // height `auto`, which would expand without a transition.
      if (open && contentRef.current.getClientRects().length === 0) return;

      setHeight(contentRef.current.scrollHeight);
    };

    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(contentRef.current);

    return () => observer.disconnect();
  }, [open]);

  // Runs after the closed styles commit, so the computed transition is the exit one. Without a height
  // transition no `transitionend` arrives, so the exit settles now instead of leaving the closed
  // content in the accessibility tree.
  useLayoutEffect(() => {
    if (phase !== "leaving" || !contentRef.current) return;

    const transitionMs = dom.getHeightTransitionMs(contentRef.current);

    if (transitionMs === 0) {
      api.settle(openEpoch);
      return;
    }

    return api.scheduleExitFallback(transitionMs + EXIT_FALLBACK_BUFFER_MS);
  }, [phase, openEpoch, api]);

  const panelHeight = open ? `${height}px` : "0px";

  return useMemo(() => {
    const root = { api, state, options };

    const stateProps = collapsibleParts.getPart("root", root).props as ReturnType<
      typeof elementProps
    >;

    const { onClick, ...triggerAttrs } = collapsibleParts.getPart("trigger", root)
      .props as React.HTMLAttributes<HTMLElement>;

    return {
      open,
      setOpen,
      disabled,

      stateProps,

      triggerAriaProps: elementProps({
        ...triggerAttrs,
        "aria-controls": contentId,
        "aria-disabled": disabled,
      }),
      triggerHandlers: elementProps({ onClick }),

      contentProps: elementProps({
        ...collapsibleParts.getPart("content", root).props,
        id: contentId,
        hidden,
        style: {
          "--collapsible-content-height": height !== undefined ? panelHeight : undefined,
        } as React.CSSProperties,
        onTransitionEnd: (event) => {
          if (event.propertyName !== "height") return;
          if (open) return;

          api.settle(openEpoch);
        },
      }),

      refs: {
        content: contentRef,
      },
    };
  }, [
    open,
    setOpen,
    disabled,
    api,
    state,
    options,
    contentId,
    hidden,
    height,
    panelHeight,
    openEpoch,
  ]);
}
