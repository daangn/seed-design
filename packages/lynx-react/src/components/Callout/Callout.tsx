import {
  callout,
  calloutSeedTagSpec,
  type CalloutVariantProps,
} from "@seed-design/lynx-css/recipes/callout";
import {
  CalloutProvider,
  useCallout,
  useCalloutCloseButton,
  type UseCalloutProps,
  type UseCalloutCloseButtonProps,
} from "@seed-design/lynx-react-callout";
import * as React from "@lynx-js/react";
import clsx from "clsx";

import { usePressFeedback } from "../../hooks/usePressFeedback";
import type { LynxHostProps, LynxTextRef, LynxViewRef } from "../../types";
import { createSlotRecipeContext } from "../../utils/create-slot-recipe-context";
import { IconSlotProvider } from "../Icon/Icon";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";

const { ClassNamesProvider, PropsProvider, useClassNames, useProps } =
  createSlotRecipeContext(callout);

////////////////////////////////////////////////////////////////////////////////////

/**
 * @platform Lynx
 *
 * Differences from web:
 * - Uses Lynx native `<view>` and `bindtap` instead of `asChild` and DOM events.
 * - The web focus ring is not supported.
 */
export interface CalloutRootProps
  extends
    Omit<CalloutVariantProps, "pressed" | "interactive" | "closeButtonPressed">,
    Pick<UseCalloutProps, "defaultOpen" | "open" | "onDismiss">,
    Omit<
      LynxHostProps<"view">,
      | keyof CalloutVariantProps
      | "defaultOpen"
      | "open"
      | "onDismiss"
      | "bindtap"
      | "main-thread:bindtap"
    >,
    Pick<UseCalloutProps, "bindtap" | "main-thread:bindtap"> {}

export const CalloutRoot = React.forwardRef<unknown, CalloutRootProps>((props, ref) => {
  const [variantProps, otherProps] = callout.splitVariantProps(props);

  const {
    children,
    className,
    defaultOpen,
    open,
    onDismiss,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    ...nativeProps
  } = otherProps;

  const api = useCallout({
    defaultOpen,
    open,
    onDismiss,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "accessibility-element": nativeProps["accessibility-element"],
    "accessibility-traits": nativeProps["accessibility-traits"],
  });

  const { interactive } = api;
  // usePressFeedback owns the press; the headless touch handlers would track an undelayed one.
  const { bindtouchstart, bindtouchend, bindtouchcancel, ...rootProps } = api.rootProps;

  const { pressed, pressTriggerProps, scaleFeedbackTargetProps } = usePressFeedback({
    disabled: !interactive,
  });

  const classNames = callout({ ...variantProps, pressed, interactive });

  const iconSlotContextValue = React.useMemo(
    () => ({
      classNames: {
        prefixIcon: classNames.prefixIcon,
        suffixIcon: classNames.suffixIcon,
      },
      deps: [variantProps.tone ?? "neutral", pressed],
    }),
    [classNames.prefixIcon, classNames.suffixIcon, pressed, variantProps.tone],
  );

  if (!api.open) return null;

  return (
    <CalloutProvider value={api}>
      <ClassNamesProvider value={classNames}>
        <PropsProvider value={variantProps}>
          <IconSlotProvider value={iconSlotContextValue}>
            <view
              {...mergeProps(
                interactive ? { flatten: false } : {},
                seedTagProps(seedTag(calloutSeedTagSpec, variantProps)),
                rootProps,
                interactive ? scaleFeedbackTargetProps : {},
                interactive ? pressTriggerProps : {},
                nativeProps,
                ref ? { ref: ref as LynxViewRef } : {},
              )}
              className={clsx(classNames.root, className)}
            >
              {children}
            </view>
          </IconSlotProvider>
        </PropsProvider>
      </ClassNamesProvider>
    </CalloutProvider>
  );
});

CalloutRoot.displayName = "CalloutRoot";

////////////////////////////////////////////////////////////////////////////////////

export interface CalloutContentProps extends LynxHostProps<"text"> {}

export const CalloutContent = React.forwardRef<unknown, CalloutContentProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const classNames = useClassNames();

  return (
    <text
      {...mergeProps(ref ? { ref: ref as LynxTextRef } : {}, nativeProps)}
      className={clsx(classNames.content, className)}
    >
      {children}
    </text>
  );
});

CalloutContent.displayName = "CalloutContent";

////////////////////////////////////////////////////////////////////////////////////

export interface CalloutTitleProps extends LynxHostProps<"text"> {}

export const CalloutTitle = React.forwardRef<unknown, CalloutTitleProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const classNames = useClassNames();

  return (
    <text
      {...mergeProps(ref ? { ref: ref as LynxTextRef } : {}, nativeProps)}
      className={clsx(classNames.title, className)}
    >
      {children}
      {"  "}
    </text>
  );
});

CalloutTitle.displayName = "CalloutTitle";

////////////////////////////////////////////////////////////////////////////////////

export interface CalloutDescriptionProps extends LynxHostProps<"text"> {}

export const CalloutDescription = React.forwardRef<unknown, CalloutDescriptionProps>(
  (props, ref) => {
    const { children, className, ...nativeProps } = props;
    const classNames = useClassNames();

    return (
      <text
        {...mergeProps(ref ? { ref: ref as LynxTextRef } : {}, nativeProps)}
        className={clsx(classNames.description, className)}
      >
        {children}
        {"  "}
      </text>
    );
  },
);

CalloutDescription.displayName = "CalloutDescription";

////////////////////////////////////////////////////////////////////////////////////

export interface CalloutLinkProps extends LynxHostProps<"text"> {}

export const CalloutLink = React.forwardRef<unknown, CalloutLinkProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const classNames = useClassNames();

  return (
    <text
      {...mergeProps(
        { "accessibility-element": true, "accessibility-traits": "link" } as const,
        nativeProps,
        ref ? { ref: ref as LynxTextRef } : {},
      )}
      className={clsx(classNames.link, className)}
    >
      {children}
    </text>
  );
});

CalloutLink.displayName = "CalloutLink";

////////////////////////////////////////////////////////////////////////////////////

export interface CalloutCloseButtonProps
  extends Omit<LynxHostProps<"view">, "bindtap">, Pick<UseCalloutCloseButtonProps, "bindtap"> {}

export const CalloutCloseButton = React.forwardRef<unknown, CalloutCloseButtonProps>(
  (props, ref) => {
    const { children, className, bindtap, ...nativeProps } = props;
    const parentVariantProps = useProps() ?? {};

    const { closeButtonProps } = useCalloutCloseButton({
      bindtap,
      "accessibility-element": nativeProps["accessibility-element"],
      "accessibility-label": nativeProps["accessibility-label"],
      "accessibility-traits": nativeProps["accessibility-traits"],
    });

    const { pressed, pressTriggerProps, scaleFeedbackTargetProps } = usePressFeedback();
    const classNames = callout({ ...parentVariantProps, closeButtonPressed: pressed });

    return (
      <view
        {...mergeProps(
          { flatten: false },
          closeButtonProps,
          scaleFeedbackTargetProps,
          pressTriggerProps,
          nativeProps,
          ref ? { ref: ref as LynxViewRef } : {},
        )}
        className={clsx(classNames.closeButton, className)}
      >
        {children}
      </view>
    );
  },
);

CalloutCloseButton.displayName = "CalloutCloseButton";
