import * as React from "@lynx-js/react";
import { OverlayView, type OverlayViewProps } from "@lynx-js/lynx-ui-overlay";
import type { CSSProperties, IntrinsicElements, OverlayProps } from "@lynx-js/types";
import { dialogDismissPolicy } from "@seed-design/headless-core";
import {
  createDialogPresence,
  dialogParts,
  groupPhase,
  isBusy,
  memberPhase,
  presenceClassName,
  presenceStatus,
  type DialogPresence,
  type DialogPresenceCallbacks,
  type DialogPresenceStatus,
  type LynxDialogInstance,
  type PresenceHandlerKey,
} from "./dialogParts.js";
import { DialogProvider, useDialogContext, type UseDialogContext } from "./useDialogContext.js";

type ViewProps = IntrinsicElements["view"];
type TextProps = IntrinsicElements["text"];

interface DialogInternals {
  instance: LynxDialogInstance;
  presence: DialogPresence;
  forceMount: boolean;
}

// Keyed on the public context value so that `UseDialogContext` stays `{ skipAnimation }`.
const internals = /*#__PURE__*/ new WeakMap<UseDialogContext, DialogInternals>();

function useDialogInternals(): DialogInternals & UseDialogContext {
  const context = useDialogContext();
  const value = internals.get(context);
  if (!value) throw new Error("Dialog parts must be rendered within a DialogRoot");
  return { ...value, skipAnimation: context.skipAnimation };
}

function resolveTransition(skipAnimation: boolean, transition: boolean | undefined) {
  return skipAnimation ? false : transition;
}

function usePresenceHandlers(presence: DialogPresence) {
  const [member] = React.useState(presence.createMember);
  React.useEffect(() => presence.register(member), [presence, member]);
  return member.handlers;
}

/** Status of the dialog passed to render-function children. */
export interface DialogStatus extends DialogPresenceStatus {}

interface StyledProps {
  className?: string;
  style?: CSSProperties;
}

////////////////////////////////////////////////////////////////////////////////////
// Root
////////////////////////////////////////////////////////////////////////////////////

export interface DialogRootProps {
  /**
   * Content of the dialog. A function receives the status of the whole dialog, which stays `open`
   * until every part has left.
   */
  children?: React.ReactNode | ((status: DialogStatus) => React.ReactNode);
  /**
   * Whether the dialog is open (controlled mode).
   */
  open?: boolean;
  /**
   * Whether the dialog is open by default (uncontrolled mode).
   * @defaultValue false
   */
  defaultOpen?: boolean;
  /**
   * Called once with the next open state when Trigger, CloseButton or Backdrop changes it. A request
   * for the current state does not call it. The close reason is not provided.
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * Turns off `transition` on every part so that open and close finish without transition classes.
   * @defaultValue false
   */
  skipAnimation?: boolean;
  /**
   * Keeps the Positioner and its parts mounted while closed. They carry `ui-closed` then.
   * @defaultValue false
   */
  forceMount?: boolean;
  /**
   * Called when the dialog has opened and the enter animations of Backdrop and Content ended.
   */
  onOpen?: () => void;
  /**
   * Called when the dialog has closed and the exit animations of Backdrop and Content ended.
   */
  onClose?: () => void;
  /**
   * Accepted for compatibility. Logs nothing.
   */
  debugLog?: boolean;
}

/**
 * @platform Lynx
 *
 * open 상태와 열림·닫힘 전환(presence)을 `@seed-design/headless-core`의 `dialogPrimitive`와
 * `createPresence`에 둡니다. native 요소를 렌더링하지 않습니다. ref, focus 관리, Escape 닫힘,
 * `asChild`, 닫힘 원인은 제공하지 않습니다.
 *
 * 열리면 Backdrop과 Content는 8 frame 동안 `ui-closed`로 그려진 뒤 전환을 시작합니다. 두 부품의
 * animation·transition이 모두 끝나야 열림·닫힘이 끝나며, 24 frame 안에 시작하지 않은 부품은 기다리지
 * 않습니다.
 */
export function DialogRoot(props: DialogRootProps): React.ReactElement {
  const {
    open,
    defaultOpen,
    onOpenChange,
    skipAnimation = false,
    forceMount = false,
    onOpen,
    onClose,
    children,
  } = props;

  const { instance } = dialogParts.useRoot(
    {
      open,
      defaultOpen,
      onOpenChange: onOpenChange && ((nextOpen) => onOpenChange(nextOpen)),
    },
    { subscribe: false },
  );

  const callbacks = React.useRef<DialogPresenceCallbacks>({ onOpen, onClose });
  callbacks.current = { onOpen, onClose };
  const [presence] = React.useState(() => createDialogPresence(instance, callbacks));
  React.useEffect(() => presence.start(), [presence]);

  const context = React.useMemo(() => {
    const value: UseDialogContext = { skipAnimation };
    internals.set(value, { instance, presence, forceMount });
    return value;
  }, [instance, presence, forceMount, skipAnimation]);

  const renderStatus = typeof children === "function";
  const phase = dialogParts.useSelector(renderStatus ? instance : undefined, groupPhase);

  return (
    <DialogProvider value={context}>
      {typeof children === "function" ? children(presenceStatus(phase ?? "left", true)) : children}
    </DialogProvider>
  );
}
DialogRoot.displayName = "DialogRoot";

////////////////////////////////////////////////////////////////////////////////////
// Trigger / CloseButton
////////////////////////////////////////////////////////////////////////////////////

/** Status passed to render-function children of Trigger and CloseButton. */
export interface DialogButtonStatus {
  /** Whether the button is pressed and not disabled. */
  active: boolean;
  /** Whether the dialog is opening or closing, which blocks taps. */
  busy: boolean;
  /** Whether taps are blocked, by `busy` or by `disabled`. */
  disabled: boolean;
}

interface DialogButtonProps extends StyledProps {
  /**
   * Content of the button. A function receives the press and busy status.
   */
  children: React.ReactNode | ((status: DialogButtonStatus) => React.ReactNode);
  /**
   * Blocks taps.
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * Adds `ui-entering`, `ui-leaving` and `ui-animating` to the class while the dialog opens or closes.
   */
  transition?: boolean;
}

type ButtonHandlerKey =
  | "bindtap"
  | "bindtouchstart"
  | "bindmousedown"
  | "bindtouchend"
  | "bindmouseup"
  | "bindtouchcancel";

// Plain background handlers like lynx-ui `Button`: a Main Thread press would add a non-empty
// hydration commit to every closed dialog.
function useDialogButton(nextOpen: boolean, props: DialogButtonProps) {
  const { children, disabled = false, className, style, transition } = props;
  const { instance, skipAnimation } = useDialogInternals();
  const phase = dialogParts.useSelector(instance, groupPhase) ?? "left";
  const busy = isBusy(phase);
  const blocked = busy || disabled;
  const [pressed, setPressed] = React.useState(false);
  const blockedRef = React.useRef(blocked);
  blockedRef.current = blocked;

  const [handlers] = React.useState((): Required<Pick<ViewProps, ButtonHandlerKey>> => {
    const press = () => {
      "background only";
      if (!blockedRef.current) setPressed(true);
    };
    const release = () => {
      "background only";
      setPressed(false);
    };

    return {
      bindtap: () => {
        "background only";
        if (!blockedRef.current) instance.api.setOpen(nextOpen);
      },
      bindtouchstart: press,
      bindmousedown: press,
      bindtouchend: release,
      bindmouseup: release,
      bindtouchcancel: release,
    };
  });

  const active = pressed && !blocked;
  const classes = [
    presenceClassName(className, phase, resolveTransition(skipAnimation, transition), false),
  ];
  if (busy) classes.push("ui-busy");
  if (active) classes.push("ui-active");
  if (blocked) classes.push("ui-disabled");

  return {
    handlers,
    style,
    className: classes.join(" "),
    content:
      typeof children === "function" ? children({ active, busy, disabled: blocked }) : children,
  };
}

export interface DialogTriggerProps extends DialogButtonProps {}

/**
 * tap하면 Dialog를 여는 native `<view>`입니다. 열림·닫힘 전환 중이거나 `disabled`이면 tap을 받지
 * 않습니다. Positioner 밖에 둡니다.
 */
export function DialogTrigger(props: DialogTriggerProps): React.ReactElement {
  const { handlers, style, className, content } = useDialogButton(true, props);

  return (
    <view {...handlers} event-through={false} style={style} className={className}>
      {content}
    </view>
  );
}
DialogTrigger.displayName = "DialogTrigger";

export interface DialogCloseButtonProps extends DialogButtonProps {}

/**
 * tap하면 Dialog를 닫는 native `<view>`입니다. 열림·닫힘 전환 중이거나 `disabled`이면 tap을 받지
 * 않습니다.
 */
export function DialogCloseButton(props: DialogCloseButtonProps): React.ReactElement {
  const { handlers, style, className, content } = useDialogButton(false, props);

  return (
    <view {...handlers} event-through={false} style={style} className={className}>
      {content}
    </view>
  );
}
DialogCloseButton.displayName = "DialogCloseButton";

////////////////////////////////////////////////////////////////////////////////////
// Positioner / Backdrop / Content
////////////////////////////////////////////////////////////////////////////////////

export interface DialogPositionerProps extends StyledProps {
  /**
   * Content of the layer. A function receives the status of Backdrop and Content, which is closed
   * while they leave.
   */
  children: React.ReactNode | ((status: DialogStatus) => React.ReactNode);
  /**
   * Accepted for compatibility. Not forwarded.
   */
  id?: string;
  /**
   * Adds `ui-entering`, `ui-leaving` and `ui-animating` to the class while the dialog opens or closes.
   */
  transition?: boolean;
  /**
   * Accepted for compatibility. Logs nothing.
   */
  debugLog?: boolean;
  /**
   * Native container name such as `"window"`. When set, the layer renders into a native
   * `<overlay>` that can cover host UI outside the Lynx view. Otherwise it renders as a
   * `position: fixed` `<view>` inside the Lynx view.
   */
  container?: OverlayViewProps["container"];
  /**
   * Display level among native overlays. Only applies when `container` is set.
   */
  overlayLevel?: OverlayViewProps["overlayLevel"];
  /**
   * Native props spread onto the layer host, the same as `overlayViewProps` of lynx-ui `OverlayView`.
   * They go to the `<overlay>` when `container` is set, and to the layer `<view>` otherwise.
   */
  dialogViewProps?: OverlayProps | ViewProps;
}

/**
 * 열려 있거나 닫힘 전환 중이거나 `forceMount`일 때만 자식을 mount하는 레이어입니다. lynx-ui
 * `OverlayView`를 사용합니다. `container`를 지정하면 native overlay에, 아니면 `position: fixed` view에
 * 렌더링합니다. overlay 모드에서는 `style`이 `<overlay>` 안의 `position: relative` view에 붙어 inset으로
 * 크기가 정해지지 않으므로 `width`·`height`를 `100%`로 채웁니다. `style`로 덮어쓸 수 있습니다.
 */
export function DialogPositioner(props: DialogPositionerProps): React.ReactElement | null {
  const { children, className, style, transition, container, overlayLevel, dialogViewProps } =
    props;
  const { instance, forceMount, skipAnimation } = useDialogInternals();
  const resolvedTransition = resolveTransition(skipAnimation, transition);

  const layerClassName = dialogParts.useSelector(instance, (state) =>
    state.mounted || forceMount
      ? presenceClassName(className, groupPhase(state), resolvedTransition, true)
      : null,
  );

  const renderStatus = typeof children === "function";
  const phase = dialogParts.useSelector(renderStatus ? instance : undefined, memberPhase);

  if (layerClassName == null) return null;

  return (
    <OverlayView
      container={container}
      overlayLevel={overlayLevel}
      className={layerClassName}
      style={{
        ...(container ? { width: "100%", height: "100%", ...style } : style),
        position: container ? "relative" : "fixed",
      }}
      overlayViewProps={
        (container
          ? dialogViewProps
          : {
              "native-interaction-enabled": true,
              flatten: false,
              ...dialogViewProps,
            }) as OverlayViewProps["overlayViewProps"]
      }
    >
      {typeof children === "function" ? children(presenceStatus(phase ?? "left", false)) : children}
    </OverlayView>
  );
}
DialogPositioner.displayName = "DialogPositioner";

interface DialogMemberProps extends StyledProps {
  children?: React.ReactNode;
  /**
   * Accepted for compatibility. Has no effect.
   */
  delayed?: boolean;
  /**
   * Adds `ui-entering`, `ui-leaving` and `ui-animating` to the class while the dialog opens or closes.
   */
  transition?: boolean;
}

function useMemberClassName(
  instance: LynxDialogInstance,
  className: string | undefined,
  transition: boolean | undefined,
) {
  return (
    dialogParts.useSelector(instance, (state) =>
      presenceClassName(className, memberPhase(state), transition, false),
    ) ?? ""
  );
}

export interface DialogBackdropProps extends DialogMemberProps {
  /**
   * Whether a tap on the backdrop closes the dialog.
   * @defaultValue true
   */
  clickToClose?: boolean;
  /**
   * Called after a backdrop tap requests the close. It does not fire while `clickToClose` is `false`
   * or while the dialog is opening or closing.
   */
  onClick?: () => void;
  /**
   * Native view props spread onto the backdrop.
   * Presence handlers and `bindtap` are reserved for the dialog.
   */
  dialogBackdropProps?: Omit<ViewProps, PresenceHandlerKey | "bindtap">;
}

/**
 * 레이어를 채우는 native `<view>`입니다. `clickToClose`(기본 `true`)이면 tap으로 Dialog를 닫으며, 열림·닫힘
 * 전환 중의 tap은 무시합니다.
 */
export function DialogBackdrop(props: DialogBackdropProps): React.ReactElement {
  const { children, className, style, transition, clickToClose, onClick, dialogBackdropProps } =
    props;
  const { instance, presence, skipAnimation } = useDialogInternals();
  const presenceClass = useMemberClassName(
    instance,
    className,
    resolveTransition(skipAnimation, transition),
  );
  const handlers = usePresenceHandlers(presence);

  const handleTap = React.useCallback(() => {
    "background only";
    // A Backdrop tap is the only outside press in Lynx, so `clickToClose` is its `closeOnInteractOutside`.
    if (!dialogDismissPolicy["outside-press"]({ closeOnInteractOutside: clickToClose })) return;
    if (isBusy(groupPhase(instance.get()))) return;
    instance.api.setOpen(false);
    onClick?.();
  }, [clickToClose, instance, onClick]);

  return (
    <view
      className={presenceClass}
      event-through={false}
      style={{ width: "100%", height: "100%", position: "absolute", ...style }}
      {...dialogBackdropProps}
      bindtap={handleTap}
      {...handlers}
    >
      {children}
    </view>
  );
}
DialogBackdrop.displayName = "DialogBackdrop";

export interface DialogContentProps extends DialogMemberProps {
  /**
   * Native view props spread onto the content view.
   * Presence handlers are reserved for the dialog.
   */
  dialogContentProps?: Omit<ViewProps, PresenceHandlerKey>;
}

/**
 * 콘텐츠 native `<view>`입니다. 위치와 외형은 `className`·`style`로 지정합니다.
 */
export function DialogContent(props: DialogContentProps): React.ReactElement {
  const { children, className, style, transition, dialogContentProps } = props;
  const { instance, presence, skipAnimation } = useDialogInternals();
  const presenceClass = useMemberClassName(
    instance,
    className,
    resolveTransition(skipAnimation, transition),
  );
  const handlers = usePresenceHandlers(presence);

  return (
    <view
      className={presenceClass}
      overlap={false}
      style={style}
      event-through={false}
      {...dialogContentProps}
      {...handlers}
    >
      {children}
    </view>
  );
}
DialogContent.displayName = "DialogContent";

////////////////////////////////////////////////////////////////////////////////////
// Title / Description
////////////////////////////////////////////////////////////////////////////////////

export interface DialogTitleProps extends TextProps {
  /**
   * @defaultValue true
   */
  "accessibility-heading"?: TextProps["accessibility-heading"];
}

/**
 * 제목 native `<text>`입니다. 스크린 리더가 제목으로 읽도록 `accessibility-heading`을 기본으로 켭니다.
 * Lynx는 Content와 제목의 접근성 연결을 제공하지 않습니다.
 */
export const DialogTitle = React.forwardRef<unknown, DialogTitleProps>((props, ref) => {
  const { children, "accessibility-heading": accessibilityHeading = true, ...nativeProps } = props;

  return (
    <text
      {...{ "accessibility-heading": accessibilityHeading }}
      {...nativeProps}
      {...(ref ? { ref: ref as TextProps["ref"] } : {})}
    >
      {children}
    </text>
  );
});
DialogTitle.displayName = "DialogTitle";

export interface DialogDescriptionProps extends TextProps {}

/** 설명 native `<text>`입니다. Lynx는 Content와 설명의 접근성 연결을 제공하지 않습니다. */
export const DialogDescription = React.forwardRef<unknown, DialogDescriptionProps>((props, ref) => {
  const { children, ...nativeProps } = props;

  return (
    <text {...nativeProps} {...(ref ? { ref: ref as TextProps["ref"] } : {})}>
      {children}
    </text>
  );
});
DialogDescription.displayName = "DialogDescription";
