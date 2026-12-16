import { ariaAttr, buttonProps, dataAttr, elementProps } from "@seed-design/dom-utils";
import { createSnackbarPrimitive, type Schedule } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { useSupports } from "@seed-design/react-supports";
import { type MouseEvent as ReactMouseEvent, useEffect, useMemo } from "react";
import { useSafeOffset } from "./useSafeOffset";

interface UseSnackbarStateProps {
  /**
   * Whether to pause the toast when interacted with
   * @default true
   */
  pauseOnInteraction?: boolean;

  /**
   * How to handle multiple snackbars.
   * - `"immediate"`: New snackbar replaces the current one instantly.
   * - `"queued"`: New snackbar waits in a queue until the current one is dismissed.
   * @default "immediate"
   */
  strategy?: "immediate" | "queued";
}

export interface CreateSnackbarOptions {
  /**
   * The duration the snackbar will be visible
   * @default 4000
   */
  timeout?: number;
  /**
   * The duration for the snackbar to kept alive before it is removed.
   * Useful for exit transitions.
   * @default 200
   */
  removeDelay?: number;
  /**
   * Function called when the snackbar has been closed and removed
   */
  onClose?: () => void;

  /**
   * The content to render in the snackbar region
   */
  render: () => React.ReactNode;

  /**
   * Override the provider-level strategy for this specific snackbar.
   * - `"immediate"`: Replace the current snackbar instantly.
   * - `"queued"`: Wait in the queue until the current one is dismissed.
   */
  strategy?: "immediate" | "queued";
}

const scheduleTimeout: Schedule = (callback, ms) => {
  const id = setTimeout(callback, ms);
  return () => clearTimeout(id);
};

const snackbarParts = /*#__PURE__*/ (() =>
  createReactParts(createSnackbarPrimitive<CreateSnackbarOptions>(scheduleTimeout), {
    region: {
      attrs: () => ({ tabIndex: -1, "aria-live": "polite", role: "region" }),
    },
    root: {
      attrs: ({ visible, dismissing }, { api }) => ({
        "data-open": dataAttr(visible),
        role: "status",
        "aria-atomic": "true",
        // Hide toasts that are animating out so VoiceOver doesn't announce them.
        "aria-hidden": ariaAttr(dismissing),
        tabIndex: 0,
        onBlur: () => api.resume(),
        onPointerEnter: () => api.pause(),
        onPointerLeave: () => api.resume(),
      }),
    },
    closeButton: {
      slot: "root",
      attrs: (_, { api }) => ({ onClick: () => api.dismiss() }),
    },
    actionButton: {
      slot: "root",
      attrs: (_, { api }) => ({
        onClick: (event: ReactMouseEvent<HTMLButtonElement>) => {
          event.stopPropagation();
          event.currentTarget.blur();
          api.dismiss();
        },
      }),
    },
  }))();

export interface UseSnackbarProps extends UseSnackbarStateProps {}

export type UseSnackbarReturn = ReturnType<typeof useSnackbar>;

export function useSnackbar({ pauseOnInteraction, strategy }: UseSnackbarProps) {
  const options = useMemo(() => ({ pauseOnInteraction, strategy }), [pauseOnInteraction, strategy]);
  const { api, state } = snackbarParts.useRoot(options);
  const { phase, current, queue } = state;

  // `advance` schedules what the new phase waits for and returns its cancel, so StrictMode's extra
  // effect run and every later phase change cancel the previous timer.
  useEffect(() => api.advance(), [api, phase, current]);

  const { overlapTracker, regionRef, regionStyle, safeOffset } = useSafeOffset();
  const isFocusVisibleSupported = useSupports("selector(:focus-visible)");

  return useMemo(() => {
    const partRoot = { api, state, options };
    const region = snackbarParts.getPart("region", partRoot);
    const rootPart = snackbarParts.getPart("root", partRoot);

    return {
      refs: {
        regionRef,
      },
      visible: rootPart.state.visible,
      queue,
      currentSnackbar: current,
      overlapTracker,
      safeOffset,

      create(options: CreateSnackbarOptions) {
        api.push(options);
      },
      dismiss() {
        api.dismiss();
      },

      regionProps: elementProps({
        ...region.props,
        style: {
          ...regionStyle,
          "--snackbar-region-offset": `${safeOffset}px`,
          pointerEvents: region.state.mounted ? undefined : "none",
          position: "fixed",
        } as React.CSSProperties,
      }),

      rootProps: elementProps({
        ...rootPart.props,
        style: {
          position: "relative",
          pointerEvents: "auto",
          "--snackbar-remove-delay": `${current?.removeDelay ?? 0}ms`,
          "--snackbar-duration": `${rootPart.state.timeout}ms`,
        } as React.CSSProperties,
        onFocus(event) {
          // if :focus-visible not supported, do not pause on focus
          if (!isFocusVisibleSupported) return;

          // only pause if focus is visible (focused using keyboard) || action label has focus
          if (event.target.matches(":focus-visible")) {
            api.pause();
          }
        },
      }),

      closeButtonProps: buttonProps({
        type: "button",
        ...snackbarParts.getPart("closeButton", partRoot).props,
      }),

      actionButtonProps: buttonProps({
        type: "button",
        ...snackbarParts.getPart("actionButton", partRoot).props,
      }),
    };
  }, [
    api,
    state,
    options,
    queue,
    current,
    safeOffset,
    regionStyle,
    overlapTracker,
    regionRef,
    isFocusVisibleSupported,
  ]);
}
