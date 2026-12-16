import { buttonProps, dataAttr, elementProps } from "@seed-design/dom-utils";
import {
  dialogPrimitive,
  type DialogPrimitiveOptions,
  type DismissDetails,
  type DismissReason,
} from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { type MouseEvent as ReactMouseEvent, useCallback, useId, useMemo, useState } from "react";

interface DialogReasonToDetailMap {
  // we might add synthetic events later if needed; currently we aim consistency; DismissibleLayer gives us native events
  trigger: { event: MouseEvent };
  closeButton: { event: MouseEvent };
  escapeKeyDown: { event: KeyboardEvent };
  interactOutside: { event: PointerEvent | TouchEvent | FocusEvent };
  cascadeDismiss: { dismissedParent: HTMLElement };
}

type DialogChangeDetails = {
  [R in keyof DialogReasonToDetailMap]: {
    /** The reason for the dialog open state change. */
    reason?: R;
  } & DialogReasonToDetailMap[R];
}[keyof DialogReasonToDetailMap];

type DialogOpenChangeReason = keyof DialogReasonToDetailMap;

const coreReasons = {
  trigger: "trigger",
  closeButton: "close-button",
  escapeKeyDown: "escape",
  interactOutside: "outside-press",
  cascadeDismiss: "cascade",
} as const satisfies Record<DialogOpenChangeReason, DismissReason>;

type DialogCoreReason = (typeof coreReasons)[DialogOpenChangeReason];

const publicReasons = {
  trigger: "trigger",
  "close-button": "closeButton",
  escape: "escapeKeyDown",
  "outside-press": "interactOutside",
  cascade: "cascadeDismiss",
} as const satisfies Record<DialogCoreReason, DialogOpenChangeReason>;

// Fields other than `reason`, such as `event`, pass through the primitive untouched.
function toCoreDetails(details: DialogChangeDetails) {
  return { ...details, reason: details.reason && coreReasons[details.reason] };
}

function toPublicDetails(details: DismissDetails): DialogChangeDetails {
  // Every open change reaches the primitive through `toCoreDetails`.
  const { reason, ...rest } = details as ReturnType<typeof toCoreDetails>;
  return { reason: reason && publicReasons[reason], ...rest } as DialogChangeDetails;
}

const dialogParts = /*#__PURE__*/ (() =>
  createReactParts(dialogPrimitive, {
    trigger: {
      attrs: ({ open }, { api }) => ({
        "aria-haspopup": "dialog",
        "aria-expanded": open,
        onClick: (e: ReactMouseEvent) => {
          if (e.defaultPrevented) return;

          api.setOpen(true, toCoreDetails({ reason: "trigger", event: e.nativeEvent }));
        },
      }),
    },
    closeButton: {
      attrs: (_, { api }) => ({
        onClick: (e: ReactMouseEvent) => {
          if (e.defaultPrevented) return;

          api.setOpen(false, toCoreDetails({ reason: "closeButton", event: e.nativeEvent }));
        },
      }),
    },
  }))();

export interface UseDialogStateProps {
  open?: boolean;

  defaultOpen?: boolean;

  onOpenChange?: (open: boolean, details?: DialogChangeDetails) => void;
}

export interface UseDialogProps extends UseDialogStateProps {
  /**
   * The role of the dialog.
   * @default "dialog"
   */
  role?: "dialog" | "alertdialog";

  /**
   * Whether the dialog should behave as a modal overlay.
   * When true, focus is trapped, background content is hidden from assistive technology,
   * and `aria-modal` is set.
   * Set to `false` to temporarily suspend modal behavior (e.g., when a Stackflow Activity
   * is pushed on top of a mounted dialog).
   * @default true
   */
  modal?: boolean;

  /**
   * Whether to close the dialog when the outside is clicked
   * @default true
   */
  closeOnInteractOutside?: boolean;

  /**
   * Whether to close the dialog when the escape key is pressed
   * @default true
   */
  closeOnEscape?: boolean;

  /**
   * Whether to enable lazy mounting
   * @default false
   */
  lazyMount?: boolean;
  /**
   * Whether to unmount on exit.
   * @default false
   */
  unmountOnExit?: boolean;
}

export type UseDialogReturn = ReturnType<typeof useDialog>;

export function useDialog(props: UseDialogProps = {}) {
  const { onOpenChange } = props;
  const primitiveOptions: DialogPrimitiveOptions = {
    open: props.open,
    defaultOpen: props.defaultOpen,
    onOpenChange:
      onOpenChange &&
      ((nextOpen, details) =>
        details === undefined
          ? onOpenChange(nextOpen)
          : onOpenChange(nextOpen, toPublicDetails(details))),
    closeOnEscape: props.closeOnEscape,
    closeOnInteractOutside: props.closeOnInteractOutside,
  };

  const root = dialogParts.useRoot(primitiveOptions);
  const { api, state } = root;
  const { open, closeOnEscape, closeOnInteractOutside } = dialogParts.getPart(
    "content",
    root,
  ).state;

  // The single write path for open state: the trigger, the close button, and the layer callbacks
  // in Dialog.tsx all pass through the primitive's dismiss guard.
  const setOpen = useCallback(
    (nextOpen: boolean, details?: DialogChangeDetails) => {
      api.setOpen(nextOpen, details && toCoreDetails(details));
    },
    [api],
  );

  const modal = props.modal ?? true;
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;

  // Presence-aware aria wiring: the content references a title/description id only
  // when that part is actually rendered, mirroring useField/usePopover — a dialog
  // without a DialogTitle/DialogDescription must not point aria-labelledby/
  // aria-describedby at a missing id.
  const [isTitleRendered, setIsTitleRendered] = useState(false);
  const titleRef = useCallback((node: HTMLElement | null) => {
    setIsTitleRendered(!!node);
  }, []);
  const [isDescriptionRendered, setIsDescriptionRendered] = useState(false);
  const descriptionRef = useCallback((node: HTMLElement | null) => {
    setIsDescriptionRendered(!!node);
  }, []);

  const stateProps = useMemo(
    () =>
      elementProps({
        "data-open": dataAttr(open),
        "data-hidden": dataAttr(!open),
      }),
    [open],
  );

  return useMemo(() => {
    // The trigger and close button slots read no options.
    const partRoot = { api, state, options: {} };

    return {
      open,
      modal,
      setOpen,
      closeOnInteractOutside,
      closeOnEscape,
      lazyMount: props.lazyMount ?? false,
      unmountOnExit: props.unmountOnExit ?? false,
      stateProps,
      refs: {
        title: titleRef,
        description: descriptionRef,
      },
      triggerProps: buttonProps({
        ...dialogParts.getPart("trigger", partRoot).props,
        ...stateProps,
      }),
      positionerProps: elementProps({
        ...stateProps,
        style: {
          pointerEvents: open ? undefined : "none",
        },
      }),
      backdropProps: elementProps({
        ...stateProps,
      }),
      contentProps: elementProps({
        ...stateProps,
        role: props.role ?? "dialog",
        "aria-modal": modal,
        ...(isTitleRendered && { "aria-labelledby": titleId }),
        ...(isDescriptionRendered && { "aria-describedby": descriptionId }),
      }),
      titleProps: elementProps({
        id: titleId,
        ...stateProps,
      }),
      descriptionProps: elementProps({
        id: descriptionId,
        ...stateProps,
      }),
      closeButtonProps: buttonProps({
        ...stateProps,
        ...dialogParts.getPart("closeButton", partRoot).props,
      }),
    };
  }, [
    api,
    state,
    open,
    modal,
    setOpen,
    closeOnInteractOutside,
    closeOnEscape,
    stateProps,
    titleId,
    descriptionId,
    isTitleRendered,
    isDescriptionRendered,
    titleRef,
    descriptionRef,
    props.role,
    props.lazyMount,
    props.unmountOnExit,
  ]);
}
