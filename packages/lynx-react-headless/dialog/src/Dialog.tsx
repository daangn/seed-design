import * as React from "@lynx-js/react";
import { OverlayView, type OverlayViewProps } from "@lynx-js/lynx-ui-overlay";
import type { BaseEvent, CSSProperties, IntrinsicElements, OverlayProps } from "@lynx-js/types";
import { dialogDismissPolicy } from "@seed-design/headless-core";
import {
  createDialogPresence,
  DialogContext,
  dialogParts,
  DialogRootContext,
  groupPhase,
  isBusy,
  memberPhase,
  presenceClassName,
  presenceStatus,
  type DialogPresence,
  type DialogPresenceCallbacks,
  type DialogRootContextValue,
  type LynxDialogInstance,
  type PresenceHandlerKey,
} from "./dialogParts.js";
import { useDialogContext } from "./useDialogContext.js";

type ViewProps = IntrinsicElements["view"];
type TextProps = IntrinsicElements["text"];

function useDialogInternals(): DialogRootContextValue {
  const root = React.useContext(DialogRootContext);
  if (!root) throw new Error("Dialog parts must be rendered within a DialogRoot");
  const { skipAnimation } = useDialogContext();
  return skipAnimation === root.skipAnimation ? root : { ...root, skipAnimation };
}

function resolveTransition(skipAnimation: boolean, transition: boolean | undefined) {
  return skipAnimation ? false : transition;
}

function usePresenceHandlers(presence: DialogPresence) {
  const [member] = React.useState(presence.createMember);
  React.useEffect(() => presence.register(member), [presence, member]);
  return member.handlers;
}

/** 함수 children이 받는 Dialog 상태입니다. */
export interface DialogStatus {
  /** 열려 있는지 여부입니다. Root는 닫힘 전환이 끝날 때까지 `true`로 둡니다. */
  open: boolean;
  /** `open`의 반대 값입니다. */
  closed: boolean;
  /** 열림 전환 중인지 여부입니다. */
  entering: boolean;
  /** 닫힘 전환 중인지 여부입니다. */
  leaving: boolean;
  /** 열림 또는 닫힘 전환 중인지 여부입니다. */
  animating: boolean;
}

interface StyledProps {
  className?: string;
  style?: CSSProperties;
}

////////////////////////////////////////////////////////////////////////////////////
// Root
////////////////////////////////////////////////////////////////////////////////////

export interface DialogRootProps {
  /**
   * Dialog 내용입니다. 함수이면 Dialog 전체 상태를 받으며, 이 상태는 모든 부품의 닫힘 전환이 끝날
   * 때까지 `open`입니다.
   */
  children?: React.ReactNode | ((status: DialogStatus) => React.ReactNode);
  /**
   * Dialog가 열려 있는지 여부입니다(제어 모드).
   */
  open?: boolean;
  /**
   * 처음에 Dialog가 열려 있는지 여부입니다(비제어 모드).
   * @defaultValue false
   */
  defaultOpen?: boolean;
  /**
   * Trigger, CloseButton, Backdrop이나 native overlay의 닫힘 요청(`container`를 지정했을 때 Android 뒤로
   * 가기)이 open 상태를 바꿀 때 다음 값으로 한 번 호출됩니다. 지금 상태와 같은 값을 요청하면 호출되지
   * 않습니다. 닫힘 원인은 전달하지 않습니다.
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * 모든 부품의 `transition`을 꺼서 전환 class 없이 열림·닫힘을 마칩니다.
   * @defaultValue false
   */
  skipAnimation?: boolean;
  /**
   * 닫혀 있는 동안에도 Positioner와 부품을 mount해 둡니다. 이때 부품은 `ui-closed`를 가집니다.
   * @defaultValue false
   */
  forceMount?: boolean;
  /**
   * Dialog가 열리고 Backdrop과 Content의 열림 animation이 끝나면 호출됩니다.
   */
  onOpen?: () => void;
  /**
   * Dialog가 닫히고 Backdrop과 Content의 닫힘 animation이 끝나면 호출됩니다.
   */
  onClose?: () => void;
  /**
   * 효과가 없습니다.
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

  const setOpen = React.useCallback(
    (nextOpen: boolean) => {
      "background only";
      instance.api.setOpen(nextOpen);
    },
    [instance],
  );

  const outer = React.useContext(DialogContext);
  const context = React.useMemo(
    (): DialogRootContextValue => ({
      instance,
      presence,
      forceMount,
      skipAnimation,
      setOpen,
      outer,
    }),
    [instance, presence, forceMount, skipAnimation, setOpen, outer],
  );

  const renderStatus = typeof children === "function";
  const phase = dialogParts.useSelector(renderStatus ? instance : undefined, groupPhase);

  return (
    <DialogRootContext.Provider value={context}>
      {typeof children === "function" ? children(presenceStatus(phase ?? "left", true)) : children}
    </DialogRootContext.Provider>
  );
}
DialogRoot.displayName = "DialogRoot";

////////////////////////////////////////////////////////////////////////////////////
// Trigger / CloseButton
////////////////////////////////////////////////////////////////////////////////////

/** Trigger와 CloseButton의 함수 children이 받는 상태입니다. */
export interface DialogButtonStatus {
  /** 눌려 있고 tap이 막히지 않았는지 여부입니다. */
  active: boolean;
  /** Dialog가 열림·닫힘 전환 중이라 tap을 막는지 여부입니다. */
  busy: boolean;
  /** `busy`나 `disabled` 때문에 tap이 막혔는지 여부입니다. */
  disabled: boolean;
}

interface DialogButtonProps extends StyledProps {
  /**
   * 버튼 내용입니다. 함수이면 눌림·전환 상태를 받습니다.
   */
  children: React.ReactNode | ((status: DialogButtonStatus) => React.ReactNode);
  /**
   * tap을 막습니다.
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * Dialog가 열림·닫힘 전환 중일 때 class에 `ui-entering`, `ui-leaving`, `ui-animating`을 더합니다.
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
   * 레이어 내용입니다. 함수이면 Backdrop과 Content의 상태를 받으며, 이 상태는 닫힘 전환 중에
   * `closed`입니다.
   */
  children: React.ReactNode | ((status: DialogStatus) => React.ReactNode);
  /**
   * 효과가 없습니다. native 요소에 전달하지 않습니다.
   */
  id?: string;
  /**
   * Dialog가 열림·닫힘 전환 중일 때 class에 `ui-entering`, `ui-leaving`, `ui-animating`을 더합니다.
   */
  transition?: boolean;
  /**
   * 효과가 없습니다.
   */
  debugLog?: boolean;
  /**
   * `"window"` 같은 native container 이름입니다. 지정하면 Lynx view 밖의 host UI도 덮을 수 있는
   * native `<overlay>`에 레이어를 렌더링합니다. 지정하지 않으면 Lynx view 안의 `position: fixed`
   * `<view>`로 렌더링합니다.
   */
  container?: OverlayViewProps["container"];
  /**
   * native overlay 사이의 표시 순서입니다. `container`를 지정했을 때만 적용됩니다.
   */
  overlayLevel?: OverlayViewProps["overlayLevel"];
  /**
   * 레이어 host에 펼치는 native props입니다. lynx-ui `OverlayView`의 `overlayViewProps`와 같습니다.
   * `container`를 지정하면 `<overlay>`에, 아니면 레이어 `<view>`에 붙습니다.
   */
  dialogViewProps?: OverlayProps | ViewProps;
}

/**
 * 열려 있거나 닫힘 전환 중이거나 `forceMount`일 때만 자식을 mount하는 레이어입니다. lynx-ui
 * `OverlayView`를 사용합니다. `container`를 지정하면 native overlay에, 아니면 `position: fixed` view에
 * 렌더링합니다. overlay 모드에서는 `style`이 `<overlay>` 안의 `position: relative` view에 붙어 inset으로
 * 크기가 정해지지 않으므로 `width`·`height`를 `100%`로 채웁니다. `style`로 덮어쓸 수 있습니다.
 * overlay 모드에서 native overlay가 닫힘을 요청하면(Android 뒤로 가기) Backdrop의 `clickToClose`와
 * 관계없이 닫습니다. native가 overlay를 이미 닫았기 때문입니다.
 */
export function DialogPositioner(props: DialogPositionerProps): React.ReactElement | null {
  const { children, className, style, transition, container, overlayLevel, dialogViewProps } =
    props;
  const { instance, forceMount, skipAnimation } = useDialogInternals();
  const resolvedTransition = resolveTransition(skipAnimation, transition);
  // Android dismisses the native overlay itself on back press and only sends `requestclose`. That
  // `<overlay>` does not show again, so a layer kept mounted by `forceMount` gets a new one.
  const [overlayKey, setOverlayKey] = React.useState(0);
  const bindrequestclose = (dialogViewProps as OverlayProps | undefined)?.bindrequestclose;
  const handleRequestClose = React.useCallback(
    (event: BaseEvent) => {
      "background only";
      bindrequestclose?.(event);
      instance.api.setOpen(false);
      if (forceMount) setOverlayKey((key) => key + 1);
    },
    [bindrequestclose, forceMount, instance],
  );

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
      key={overlayKey}
      container={container}
      overlayLevel={overlayLevel}
      className={layerClassName}
      style={{
        ...(container ? { width: "100%", height: "100%", ...style } : style),
        position: container ? "relative" : "fixed",
      }}
      overlayViewProps={
        (container
          ? { ...dialogViewProps, bindrequestclose: handleRequestClose }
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
   * 효과가 없습니다.
   */
  delayed?: boolean;
  /**
   * Dialog가 열림·닫힘 전환 중일 때 class에 `ui-entering`, `ui-leaving`, `ui-animating`을 더합니다.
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
   * Backdrop을 tap하면 Dialog를 닫을지 여부입니다.
   * @defaultValue true
   */
  clickToClose?: boolean;
  /**
   * Backdrop tap이 닫힘을 요청한 뒤 호출됩니다. `clickToClose`가 `false`이거나 Dialog가 열림·닫힘
   * 전환 중이면 호출되지 않습니다.
   */
  onClick?: () => void;
  /**
   * Backdrop에 펼치는 native view props입니다.
   * presence 이벤트 handler와 `bindtap`은 Dialog가 사용합니다.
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
   * Content view에 펼치는 native view props입니다.
   * presence 이벤트 handler는 Dialog가 사용합니다.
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
