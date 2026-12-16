import * as React from "@lynx-js/react";
import { runOnMainThread } from "@lynx-js/react";
import { useMemoizedFn } from "@lynx-js/lynx-ui-common";
import {
  SheetBackdrop,
  SheetContent,
  SheetRoot,
  SheetView,
  type SheetBackdropProps,
  type SheetContentProps,
  type SheetRootProps,
  type SheetRootRef,
  type SheetSnapPoint,
  type SheetTransition,
  type SheetViewProps,
  useSheetContext,
} from "./engine";
import type { BaseEvent, IntrinsicElements, OverlayProps } from "@lynx-js/types";
import type { DismissReason } from "@seed-design/headless-core";
import { bottomSheetParts, toCoreReason, toPublicReason } from "./bottomSheetParts.js";
import { useBottomSheetCloseButton } from "./useBottomSheetCloseButton.js";
import {
  BottomSheetProvider,
  useBottomSheetContext,
  type BottomSheetOpenChangeDetails,
  type UseBottomSheetContext,
} from "./useBottomSheetContext.js";
import { useBottomSheetTrigger } from "./useBottomSheetTrigger.js";

// The engine already owns mount gating and drag handling. Handle is its component, unchanged.
export {
  SheetHandle as BottomSheetHandle,
  type SheetHandleProps as BottomSheetHandleProps,
} from "./engine";

type ViewProps = IntrinsicElements["view"];

const SKIP_ANIMATION_TRANSITION: SheetTransition = { type: "tween", duration: 0 };

export type BottomSheetRootRef = SheetRootRef;

/** `snapPoints`의 항목이다. 숫자(px), 비율 문자열, `"fit"`, 범위가 있는 fit(`{ fit: true, min, max }`)을 쓸 수 있다. */
export type BottomSheetSnapPoint = SheetSnapPoint;

export interface BottomSheetRootProps extends Omit<
  SheetRootProps,
  "show" | "defaultShow" | "onShowChange"
> {
  /**
   * 시트가 열려 있는지 여부입니다(controlled). 내부 시트 엔진의 `show`로 전달합니다.
   */
  open?: boolean;
  /**
   * 처음에 시트가 열려 있는지 여부입니다(uncontrolled). 내부 시트 엔진의 `defaultShow`로 전달합니다.
   * @defaultValue false
   */
  defaultOpen?: boolean;
  /**
   * Trigger, CloseButton, Backdrop, 드래그가 열림 상태를 바꾸면 바뀐 원인(`reason`)과 함께 한 번 호출합니다.
   * Root ref나 `open` prop으로 바꾼 상태는 알리지 않습니다.
   */
  onOpenChange?: (open: boolean, details: BottomSheetOpenChangeDetails) => void;
  /**
   * 무엇이 열림 상태를 바꿨든 시트가 다 열리면 `true`, 다 닫히면 `false`로 호출합니다. `false`는 레이어가
   * 화면에서 제거된 뒤에 오므로, 이때 띄운 UI(스낵바 등)는 닫히는 레이어에 가려지거나 붙지 않습니다.
   * `forceMount`이면 레이어가 mount된 채 남으므로 `false`는 닫힘이 끝났다는 뜻일 뿐 레이어는 화면에 있습니다.
   */
  onAnimationEnd?: (open: boolean) => void;
  /**
   * Trigger로 열 때 애니메이션 없이 엽니다. Content에 전환을 직접 지정하지 않으면 열림, 닫힘, snap 전환을
   * 즉시 끝냅니다.
   * @defaultValue false
   */
  skipAnimation?: boolean;
}

/**
 * @platform Lynx
 *
 * 내부 `SheetRoot` 엔진에 open 상태 이름, 열림 변경 reason, `skipAnimation`을 연결합니다.
 * ref는 `open`·`close`·`snapTo`·`expand`·`collapse`를 제공하며, ref로 바꾼 열림 상태는 `onOpenChange`로
 * 알리지 않습니다.
 */
export const BottomSheetRoot = React.forwardRef<SheetRootRef, BottomSheetRootProps>(
  (props, forwardedRef) => {
    const {
      open,
      defaultOpen,
      onOpenChange,
      onAnimationEnd,
      onOpen,
      onSnapChange,
      skipAnimation = false,
      forceMount = false,
      children,
      ...sheetProps
    } = props;

    // The engine renders and owns the open state; the primitive mirrors its events. Subscribing would
    // re-render Root on every open change, which the engine already does below it.
    const { instance, api } = bottomSheetParts.useRoot(
      {
        open,
        defaultOpen,
        onOpenChange: (nextOpen, details) => {
          // A reason-less change is programmatic (Root ref), which `onOpenChange` does not report.
          if (details?.reason) onOpenChange?.(nextOpen, { reason: toPublicReason(details.reason) });
        },
      },
      { subscribe: false },
    );

    const engineRef = React.useRef<SheetRootRef | null>(null);
    // The engine reports ref calls and user actions through the same `onShowChange`. Trigger,
    // CloseButton and Backdrop keep a reason only while they call the engine, and ref calls keep the
    // requested open value so that change goes without a reason. With neither, the engine changed the
    // state itself, which is a drag.
    const pendingReasonRef = React.useRef<DismissReason | null>(null);
    const imperativeOpenRef = React.useRef<boolean | null>(null);

    const [handle] = React.useState<SheetRootRef>(() => {
      const request = (nextOpen: boolean, action: (engine: SheetRootRef) => void) => {
        "background only";
        imperativeOpenRef.current = nextOpen;
        if (engineRef.current) action(engineRef.current);
      };

      return {
        open: (options) => request(true, (engine) => engine.open(options)),
        close: (options) => request(false, (engine) => engine.close(options)),
        snapTo: (index, options) => request(true, (engine) => engine.snapTo(index, options)),
        expand: (options) => request(true, (engine) => engine.expand(options)),
        collapse: (options) => request(true, (engine) => engine.collapse(options)),
      };
    });

    const rootRef = React.useRef(handle);
    React.useImperativeHandle(forwardedRef, () => handle, [handle]);

    const handleShowChange = useMemoizedFn((nextOpen: boolean) => {
      "background only";
      const reason = pendingReasonRef.current;

      if (reason === null && imperativeOpenRef.current === nextOpen) {
        api.setOpen(nextOpen);
        return;
      }

      imperativeOpenRef.current = null;
      api.setOpen(nextOpen, { reason: reason ?? toCoreReason("drag") });
    });

    const setOpen = useMemoizedFn<UseBottomSheetContext["setOpen"]>((nextOpen, details) => {
      "background only";
      imperativeOpenRef.current = null;

      if (open !== undefined) {
        api.setOpen(nextOpen, { reason: toCoreReason(details.reason) });
        return;
      }

      const engine = engineRef.current;
      if (!engine) return;
      const options = skipAnimation ? { animate: false } : undefined;
      pendingReasonRef.current = toCoreReason(details.reason);

      try {
        if (nextOpen) engine.open(options);
        else engine.close(options);
      } finally {
        pendingReasonRef.current = null;
      }
    });

    const handleOpen = useMemoizedFn(() => {
      "background only";
      api.settle(instance.get().openEpoch);
      onOpen?.();
      onAnimationEnd?.(true);
    });

    const handleLayerUnmount = useMemoizedFn(() => {
      "background only";
      const epoch = instance.get().openEpoch;

      return () => {
        api.settle(epoch);
        onAnimationEnd?.(false);
      };
    });

    const handleSnapChange = useMemoizedFn((index: number, value: number) => {
      "background only";
      api.setSnapIndex(index);
      onSnapChange?.(index, value);
    });

    const context = React.useMemo<Omit<UseBottomSheetContext, "layerSize">>(
      () => ({ rootRef, skipAnimation, forceMount, setOpen }),
      [rootRef, skipAnimation, forceMount, setOpen],
    );

    return (
      <SheetRoot
        {...sheetProps}
        forceMount={forceMount}
        ref={engineRef}
        show={open}
        defaultShow={defaultOpen}
        onShowChange={handleShowChange}
        onOpen={handleOpen}
        onSnapChange={handleSnapChange}
      >
        <BottomSheetContextProvider value={context} onLayerUnmount={handleLayerUnmount}>
          {children}
        </BottomSheetContextProvider>
      </SheetRoot>
    );
  },
);

BottomSheetRoot.displayName = "BottomSheetRoot";

/**
 * Adds the layer size the engine measured to the Root context. Calls `onLayerUnmount` when the
 * closed layer unmounts, and its returned function once the removal reaches the main thread.
 */
function BottomSheetContextProvider(props: {
  value: Omit<UseBottomSheetContext, "layerSize">;
  onLayerUnmount: () => () => void;
  children?: React.ReactNode;
}): React.ReactElement {
  const { value, onLayerUnmount, children } = props;
  const { layerSize, mounted } = useSheetContext();
  // The engine's `onClose` comes before the layer unmounts, so native UI shown then attaches to the
  // closing overlay. Even after the unmount commits, an effect can run before the main thread applies
  // the patch, so the close is reported after one main thread round trip.
  const prevMountedRef = React.useRef(mounted);
  // Bumped on every mount change. A close is not reported if the layer mounted again during the
  // round trip, even if it closed again after that.
  const generationRef = React.useRef(0);

  React.useEffect(() => {
    if (prevMountedRef.current === mounted) return;
    prevMountedRef.current = mounted;
    const generation = ++generationRef.current;
    if (mounted) return;
    const onClosed = onLayerUnmount();

    void runOnMainThread(() => {
      "main thread";
    })().then(() => {
      if (generationRef.current === generation) onClosed();
    });
  }, [mounted, onLayerUnmount]);

  const context = React.useMemo<UseBottomSheetContext>(
    () => ({ ...value, layerSize }),
    [value, layerSize],
  );

  return <BottomSheetProvider value={context}>{children}</BottomSheetProvider>;
}

export interface BottomSheetTriggerProps extends ViewProps {}

/**
 * tap하면 시트를 여는 native `<view>`입니다. `onOpenChange`에 `"trigger"` reason을 전달합니다. Positioner 밖에 둡니다.
 */
export const BottomSheetTrigger = React.forwardRef<unknown, BottomSheetTriggerProps>(
  (props, ref) => {
    const { children, bindtap, ...nativeProps } = props;
    const { triggerProps } = useBottomSheetTrigger({ bindtap });

    return (
      <view {...triggerProps} {...nativeProps} {...(ref ? { ref: ref as ViewProps["ref"] } : {})}>
        {children}
      </view>
    );
  },
);

BottomSheetTrigger.displayName = "BottomSheetTrigger";

export interface BottomSheetCloseButtonProps extends ViewProps {}

/**
 * tap하면 시트를 닫는 native `<view>`입니다. `onOpenChange`에 `"closeButton"` reason을 전달합니다.
 */
export const BottomSheetCloseButton = React.forwardRef<unknown, BottomSheetCloseButtonProps>(
  (props, ref) => {
    const { children, bindtap, ...nativeProps } = props;
    const { closeButtonProps } = useBottomSheetCloseButton({ bindtap });

    return (
      <view
        {...closeButtonProps}
        {...nativeProps}
        {...(ref ? { ref: ref as ViewProps["ref"] } : {})}
      >
        {children}
      </view>
    );
  },
);

BottomSheetCloseButton.displayName = "BottomSheetCloseButton";

export interface BottomSheetPositionerProps extends SheetViewProps {}

/**
 * lynx-ui `SheetView`입니다. `container`를 지정하면 `SheetView`가 레이어를 `position: relative`로
 * 바꾸므로, overlay 레이어를 채우도록 너비와 높이를 `100%`로 맞춥니다.
 * native overlay가 닫힘을 요청하면(Android 뒤로 가기) Backdrop의 `clickToClose`와 관계없이 `"dismiss"`
 * reason으로 닫습니다. native가 overlay를 이미 닫았기 때문입니다.
 */
export function BottomSheetPositioner(props: BottomSheetPositionerProps): React.ReactElement {
  const { container, style, nativeProps, ...viewProps } = props;
  const { forceMount, setOpen } = useBottomSheetContext();
  // Android dismisses the native overlay itself on back press and only sends `requestclose`. That
  // `<overlay>` does not show again, so a layer kept mounted by `forceMount` gets a new one.
  const [overlayKey, setOverlayKey] = React.useState(0);
  const bindrequestclose = (nativeProps as OverlayProps | undefined)?.bindrequestclose;

  const handleRequestClose = useMemoizedFn((event: BaseEvent) => {
    "background only";
    bindrequestclose?.(event);
    setOpen(false, { reason: "dismiss" });
    if (forceMount) setOverlayKey((key) => key + 1);
  });

  const positionerStyle = container ? { width: "100%", height: "100%", ...style } : style;

  const overlayProps: ViewProps & Pick<OverlayProps, "bindrequestclose"> = {
    ...(nativeProps as ViewProps | undefined),
    bindrequestclose: handleRequestClose,
  };

  return (
    <SheetView
      {...viewProps}
      key={overlayKey}
      container={container}
      style={positionerStyle}
      nativeProps={container ? overlayProps : nativeProps}
    />
  );
}

BottomSheetPositioner.displayName = "BottomSheetPositioner";

export interface BottomSheetBackdropProps extends SheetBackdropProps {}

/**
 * lynx-ui `SheetBackdrop`입니다. `clickToClose`(기본 `true`)이면 tap으로 시트를 닫고 `onOpenChange`에
 * `"interactOutside"` reason을 전달합니다. `onClick`은 닫기 여부와 관계없이 닫기 전에 호출합니다.
 */
export function BottomSheetBackdrop(props: BottomSheetBackdropProps): React.ReactElement {
  const { clickToClose = true, onClick, ...backdropProps } = props;
  const { setOpen } = useBottomSheetContext();

  const handleClick = useMemoizedFn(() => {
    "background only";
    onClick?.();
    if (clickToClose) setOpen(false, { reason: "interactOutside" });
  });

  return <SheetBackdrop {...backdropProps} clickToClose={false} onClick={handleClick} />;
}

BottomSheetBackdrop.displayName = "BottomSheetBackdrop";

export interface BottomSheetContentProps extends SheetContentProps {}

/**
 * `SheetContent`입니다. Root의 `skipAnimation`이면 직접 지정하지 않은 전환을 즉시 끝냅니다.
 */
export function BottomSheetContent(props: BottomSheetContentProps): React.ReactElement {
  const { snapAnimation, enterAnimation, exitAnimation, ...contentProps } = props;
  const { skipAnimation } = useBottomSheetContext();
  const fallback = skipAnimation ? SKIP_ANIMATION_TRANSITION : undefined;

  return (
    <SheetContent
      {...contentProps}
      snapAnimation={snapAnimation ?? fallback}
      enterAnimation={enterAnimation ?? fallback}
      exitAnimation={exitAnimation ?? fallback}
    />
  );
}

BottomSheetContent.displayName = "BottomSheetContent";
