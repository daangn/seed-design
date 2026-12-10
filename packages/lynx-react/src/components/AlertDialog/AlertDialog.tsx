import {
  DialogBackdrop as HeadlessDialogBackdrop,
  DialogCloseButton as HeadlessDialogCloseButton,
  DialogContent as HeadlessDialogContent,
  DialogDescription as HeadlessDialogDescription,
  DialogPositioner as HeadlessDialogPositioner,
  DialogRoot as HeadlessDialogRoot,
  DialogTitle as HeadlessDialogTitle,
  DialogTrigger as HeadlessDialogTrigger,
  type DialogBackdropProps as HeadlessDialogBackdropProps,
  type DialogCloseButtonProps as HeadlessDialogCloseButtonProps,
  type DialogContentProps as HeadlessDialogContentProps,
  type DialogPositionerProps as HeadlessDialogPositionerProps,
  type DialogRootProps as HeadlessDialogRootProps,
  type DialogTriggerProps as HeadlessDialogTriggerProps,
} from "@seed-design/lynx-react-dialog";
import {
  forwardRef,
  useMemo,
  type ForwardRefExoticComponent,
  type PropsWithoutRef,
  type ReactElement,
  type RefAttributes,
} from "@lynx-js/react";
import {
  alertDialog,
  alertDialogSeedTagSpec,
  type AlertDialogVariantProps,
} from "@seed-design/lynx-css/recipes/alert-dialog";
import clsx from "clsx";

import type { LynxAccessibilityProps, LynxHostProps, LynxViewRef } from "../../types";
import { createSlotRecipeContext } from "../../utils/create-slot-recipe-context";
import { useStyleProps, type StyleProps } from "../../utils/styled";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";
import {
  AccessibilityElementScope,
  getAccessibleText,
  useInsideAccessibilityElement,
} from "../../utils/accessibility";
import { ScrollContainerContext } from "@seed-design/lynx-react-use-press-tap";
import { OverlaySafeAreaProvider } from "@seed-design/lynx-react-use-safe-area";
import { useDialogSafeAreaStyle } from "../private/DialogSafeArea";

type AlertDialogComponent<Props> = ((props: Props) => ReactElement) & {
  displayName?: string;
};

type LynxForwardRefComponent<T, Props> = ForwardRefExoticComponent<
  PropsWithoutRef<Props> & RefAttributes<T>
>;

const { ClassNamesProvider, useClassNames } = createSlotRecipeContext(alertDialog);

// SEED recipe animates the `ui-entering`/`ui-open`/`ui-closed` classes, so parts opt into
// lynx-ui transition classes by default. Root `skipAnimation` turns them off in the headless parts.
// Alert semantics are defaults on top of `@seed-design/lynx-react-dialog` options:
// Backdrop `clickToClose` and Content native accessibility. Title heading comes from the headless part.

////////////////////////////////////////////////////////////////////////////////////
// Root
////////////////////////////////////////////////////////////////////////////////////

export interface AlertDialogRootProps
  extends AlertDialogVariantProps, Omit<HeadlessDialogRootProps, keyof AlertDialogVariantProps> {}

/**
 * @platform Lynx — `@seed-design/lynx-react-dialog` 위에 alert dialog recipe를 조립한다.
 * Lynx primitive는 ref, `asChild`, focus 관리, Escape 키로 닫기, 닫힘 사유를 지원하지 않는다.
 */
export const AlertDialogRoot = forwardRef<never, AlertDialogRootProps>((props, _ref) => {
  const [variantProps, restProps] = alertDialog.splitVariantProps(props);
  const { children, ...rootProps } = restProps;
  const { skipAnimation } = variantProps;
  // variantProps is a new object on every render, so memoize on the variant value.
  const classNames = useMemo(() => alertDialog({ skipAnimation }), [skipAnimation]);

  return (
    <ClassNamesProvider value={classNames}>
      <HeadlessDialogRoot {...rootProps} skipAnimation={skipAnimation === true}>
        {children}
      </HeadlessDialogRoot>
    </ClassNamesProvider>
  );
}) as AlertDialogComponent<AlertDialogRootProps>;

AlertDialogRoot.displayName = "AlertDialogRoot";

////////////////////////////////////////////////////////////////////////////////////
// Trigger
////////////////////////////////////////////////////////////////////////////////////

export interface AlertDialogTriggerProps
  extends HeadlessDialogTriggerProps, Pick<LynxAccessibilityProps, "accessibility-label"> {}

/** @platform Lynx — `asChild`와 ref를 지원하지 않는다. */
export const AlertDialogTrigger = forwardRef<never, AlertDialogTriggerProps>((props, _ref) => {
  const {
    children,
    transition = true,
    "accessibility-label": accessibilityLabel,
    ...triggerProps
  } = props;

  const insideAccessibilityElement = useInsideAccessibilityElement();

  return (
    <HeadlessDialogTrigger {...triggerProps} transition={transition}>
      {(status) => {
        const content = typeof children === "function" ? children(status) : children;
        const label = accessibilityLabel ?? getAccessibleText(content);

        if (process.env.NODE_ENV !== "production" && !insideAccessibilityElement && !label) {
          console.warn(
            "AlertDialogTrigger: `accessibility-label` is required when children have no text.",
          );
        }

        // lynx-ui DialogButton does not forward native accessibility props, so the inner view owns
        // the semantics.
        const viewProps = {
          flatten: false,
          "accessibility-element": true,
          "accessibility-role-description": "button",
          "accessibility-traits": triggerProps.disabled ? "disabled" : "button",
          "accessibility-label": label || undefined,
        } as const;

        return (
          <view {...viewProps}>
            <AccessibilityElementScope>{content}</AccessibilityElementScope>
          </view>
        );
      }}
    </HeadlessDialogTrigger>
  );
}) as AlertDialogComponent<AlertDialogTriggerProps>;

AlertDialogTrigger.displayName = "AlertDialogTrigger";

////////////////////////////////////////////////////////////////////////////////////
// Positioner
////////////////////////////////////////////////////////////////////////////////////

export interface AlertDialogPositionerProps extends HeadlessDialogPositionerProps {}

function AlertDialogPositionerLayer(props: AlertDialogPositionerProps) {
  const { className, style, transition = true, ...positionerProps } = props;
  const classNames = useClassNames();
  const safeAreaStyle = useDialogSafeAreaStyle();

  return (
    <HeadlessDialogPositioner
      {...positionerProps}
      className={clsx(classNames.positioner, className)}
      style={{ ...safeAreaStyle, ...style }}
      transition={transition}
    />
  );
}

/**
 * @platform Lynx — `DialogView`에 대응하며 ref를 지원하지 않는다.
 *
 * `container`를 지정하면 `SeedProvider`의 `windowSafeAreaInsets`가 있을 때 그 값으로 padding을 정한다.
 */
export const AlertDialogPositioner = forwardRef<never, AlertDialogPositionerProps>(
  (props, _ref) => (
    // The safe area must be set outside the Layer that computes padding so window-based values
    // reach the padding.
    <OverlaySafeAreaProvider container={props.container}>
      <AlertDialogPositionerLayer {...props} />
    </OverlaySafeAreaProvider>
  ),
) as AlertDialogComponent<AlertDialogPositionerProps>;

AlertDialogPositioner.displayName = "AlertDialogPositioner";

////////////////////////////////////////////////////////////////////////////////////
// Backdrop
////////////////////////////////////////////////////////////////////////////////////

export interface AlertDialogBackdropProps extends HeadlessDialogBackdropProps {
  /**
   * backdrop을 탭했을 때 alert dialog를 닫을지 여부입니다.
   * @defaultValue false
   */
  clickToClose?: HeadlessDialogBackdropProps["clickToClose"];
}

/**
 * @platform Lynx — ref를 지원하지 않는다. `dialogBackdropProps`의 presence handler와 `bindtap`은
 * dialog가 사용한다. `onClick`은 tap으로 dialog가 닫힐 때만 호출되므로 `clickToClose`가 `false`이면
 * 호출되지 않는다.
 */
export const AlertDialogBackdrop = forwardRef<never, AlertDialogBackdropProps>((props, _ref) => {
  const { className, transition = true, clickToClose = false, ...backdropProps } = props;
  const classNames = useClassNames();

  return (
    <HeadlessDialogBackdrop
      {...backdropProps}
      className={clsx(classNames.backdrop, className)}
      transition={transition}
      clickToClose={clickToClose}
    />
  );
}) as AlertDialogComponent<AlertDialogBackdropProps>;

AlertDialogBackdrop.displayName = "AlertDialogBackdrop";

////////////////////////////////////////////////////////////////////////////////////
// Content
////////////////////////////////////////////////////////////////////////////////////

export interface AlertDialogContentProps
  extends HeadlessDialogContentProps, LynxAccessibilityProps {}

/**
 * @platform Lynx — ref를 지원하지 않는다. 접근성 props는 `dialogContentProps`를 통해 content view에
 * 적용되며 `dialogContentProps`가 우선한다. `dialogContentProps`의 presence handler는 dialog가 사용하고,
 * 나머지 native props와 callback은 그대로 전달한다.
 * iOS는 접근성 element 안에 중첩된 접근성 element를 숨기므로 content view를 접근성 element로 만들지 않고
 * title, description, action을 각각 노출한다.
 */
export const AlertDialogContent = forwardRef<never, AlertDialogContentProps>((props, _ref) => {
  const {
    children,
    className,
    style,
    delayed,
    transition = true,
    dialogContentProps,
    ...accessibilityProps
  } = props;

  const classNames = useClassNames();

  return (
    <HeadlessDialogContent
      className={clsx(classNames.content, className)}
      style={style}
      delayed={delayed}
      transition={transition}
      dialogContentProps={mergeProps(seedTagProps(seedTag(alertDialogSeedTagSpec)), {
        ...accessibilityProps,
        ...dialogContentProps,
      })}
    >
      <scroll-view className={classNames.scrollArea} scroll-orientation="vertical">
        <view className={classNames.scrollContent}>
          <ScrollContainerContext.Provider value={true}>{children}</ScrollContainerContext.Provider>
        </view>
      </scroll-view>
    </HeadlessDialogContent>
  );
}) as AlertDialogComponent<AlertDialogContentProps>;

AlertDialogContent.displayName = "AlertDialogContent";

////////////////////////////////////////////////////////////////////////////////////
// Local slots
////////////////////////////////////////////////////////////////////////////////////

export interface AlertDialogHeaderProps
  extends StyleProps, Omit<LynxHostProps<"view">, keyof StyleProps> {}

export const AlertDialogHeader: LynxForwardRefComponent<unknown, AlertDialogHeaderProps> =
  forwardRef<unknown, AlertDialogHeaderProps>((props, ref) => {
    const { style, restProps } = useStyleProps(props);
    const { children, className, ...nativeProps } = restProps;
    const classNames = useClassNames();

    return (
      <view
        {...mergeProps(
          { style: style as never },
          nativeProps,
          ref ? ({ ref: ref as LynxViewRef } as Record<string, unknown>) : {},
        )}
        className={clsx(classNames.header, className)}
      >
        {children}
      </view>
    );
  });

AlertDialogHeader.displayName = "AlertDialogHeader";

export interface AlertDialogTitleProps
  extends StyleProps, Omit<LynxHostProps<"text">, keyof StyleProps> {
  /**
   * @defaultValue true
   */
  "accessibility-heading"?: LynxHostProps<"text">["accessibility-heading"];
}

export const AlertDialogTitle: LynxForwardRefComponent<unknown, AlertDialogTitleProps> = forwardRef<
  unknown,
  AlertDialogTitleProps
>((props, ref) => {
  const { style, restProps } = useStyleProps(props);
  const { className, ...titleProps } = restProps;
  const classNames = useClassNames();

  return (
    <HeadlessDialogTitle
      {...mergeProps({ style }, titleProps, ref ? { ref } : {})}
      className={clsx(classNames.title, className)}
    />
  );
});

AlertDialogTitle.displayName = "AlertDialogTitle";

export interface AlertDialogDescriptionProps
  extends StyleProps, Omit<LynxHostProps<"text">, keyof StyleProps> {}

export const AlertDialogDescription: LynxForwardRefComponent<unknown, AlertDialogDescriptionProps> =
  forwardRef<unknown, AlertDialogDescriptionProps>((props, ref) => {
    const { style, restProps } = useStyleProps(props);
    const { className, ...descriptionProps } = restProps;
    const classNames = useClassNames();

    return (
      <HeadlessDialogDescription
        {...mergeProps({ style }, descriptionProps, ref ? { ref } : {})}
        className={clsx(classNames.description, className)}
      />
    );
  });

AlertDialogDescription.displayName = "AlertDialogDescription";

export interface AlertDialogFooterProps
  extends StyleProps, Omit<LynxHostProps<"view">, keyof StyleProps> {}

export const AlertDialogFooter: LynxForwardRefComponent<unknown, AlertDialogFooterProps> =
  forwardRef<unknown, AlertDialogFooterProps>((props, ref) => {
    const { style, restProps } = useStyleProps(props);
    const { children, className, ...nativeProps } = restProps;
    const classNames = useClassNames();

    return (
      <view
        {...mergeProps(
          { style: style as never },
          nativeProps,
          ref ? ({ ref: ref as LynxViewRef } as Record<string, unknown>) : {},
        )}
        className={clsx(classNames.footer, className)}
      >
        {children}
      </view>
    );
  });

AlertDialogFooter.displayName = "AlertDialogFooter";

////////////////////////////////////////////////////////////////////////////////////
// Action
////////////////////////////////////////////////////////////////////////////////////

export interface AlertDialogActionProps extends HeadlessDialogCloseButtonProps {}

/** @platform Lynx — `DialogClose`에 대응하며 `asChild`와 ref를 지원하지 않는다. */
export const AlertDialogAction = forwardRef<never, AlertDialogActionProps>((props, _ref) => {
  const { className, transition = true, ...closeProps } = props;
  const classNames = useClassNames();

  return (
    <HeadlessDialogCloseButton
      {...closeProps}
      className={clsx(classNames.action, className)}
      transition={transition}
    />
  );
}) as AlertDialogComponent<AlertDialogActionProps>;

AlertDialogAction.displayName = "AlertDialogAction";
