import * as React from "@lynx-js/react";
import clsx from "clsx";

import {
  floatingActionButton,
  floatingActionButtonSeedTagSpec,
  glassTint as floatingActionButtonGlassTint,
  type FloatingActionButtonVariantProps,
} from "@seed-design/lynx-css/recipes/floating-action-button";
import { useActionButton, type UseActionButtonProps } from "@seed-design/lynx-react-action-button";

import { usePressFeedback } from "../../hooks/usePressFeedback";
import type {
  LynxHostProps,
  LynxPressableProps,
  LynxStyle,
  LynxTextProps,
  LynxTextRef,
  LynxViewRef,
  LynxViewProps,
} from "../../types";
import { createSlotRecipeContext } from "../../utils/create-slot-recipe-context";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";
import {
  LiquidGlassView,
  useLiquidGlass,
  withGlassVariants,
  type ActiveLiquidGlass,
  type LiquidGlassProps,
} from "../private/LiquidGlass";
import { InternalIcon, type InternalIconProps } from "../Icon/Icon";

const { ClassNamesProvider, useClassNames, withContext } =
  createSlotRecipeContext(floatingActionButton);

type FloatingActionButtonPublicVariantProps = Omit<
  FloatingActionButtonVariantProps,
  "pressed" | "transitionEnabled" | "glass"
>;

const LabelWidthContext = React.createContext<React.Dispatch<
  React.SetStateAction<number | undefined>
> | null>(null);

interface FloatingActionButtonRootViewProps
  extends Omit<FloatingActionButtonVariantProps, "glass">, LynxHostProps<"view"> {
  liquidGlass: ActiveLiquidGlass | null;
}

const FloatingActionButtonRootView = React.forwardRef<unknown, FloatingActionButtonRootViewProps>(
  (props, ref) => {
    const { liquidGlass, ...restProps } = props;
    const [splitVariantProps, otherProps] = floatingActionButton.splitVariantProps(restProps);
    const variantProps = withGlassVariants(splitVariantProps, liquidGlass);
    const { children, className, style, ...nativeProps } = otherProps;
    const initiallyExtended = React.useRef(variantProps.extended !== false);
    const [labelWidth, setLabelWidth] = React.useState<number>();

    const classNames = floatingActionButton({
      ...variantProps,
      transitionEnabled: labelWidth !== undefined || !initiallyExtended.current,
    });

    return (
      <ClassNamesProvider value={classNames}>
        <LabelWidthContext.Provider value={setLabelWidth}>
          {liquidGlass ? (
            <LiquidGlassView
              {...mergeProps(
                { style: { "--fab-label-width": `${labelWidth ?? 0}px` } as LynxStyle },
                seedTagProps(seedTag(floatingActionButtonSeedTagSpec, variantProps)),
                ref ? { ref } : {},
                nativeProps,
                { style },
              )}
              glass={liquidGlass}
              disabled={variantProps.disabled ?? false}
              tint={
                variantProps.pressed
                  ? floatingActionButtonGlassTint.base.pressed
                  : floatingActionButtonGlassTint.base.enabled
              }
              className={clsx(classNames.root, className)}
            >
              {children}
            </LiquidGlassView>
          ) : (
            <view
              {...mergeProps(
                {
                  style: { "--fab-label-width": `${labelWidth ?? 0}px` } as LynxViewProps["style"],
                  ...seedTagProps(seedTag(floatingActionButtonSeedTagSpec, variantProps)),
                },
                ref ? { ref: ref as LynxViewRef } : {},
                nativeProps,
                { style },
              )}
              className={clsx(classNames.root, className)}
            >
              {children}
            </view>
          )}
        </LabelWidthContext.Provider>
      </ClassNamesProvider>
    );
  },
);

FloatingActionButtonRootView.displayName = "FloatingActionButtonRootView";

////////////////////////////////////////////////////////////////////////////////////

/**
 * @platform Lynx
 *
 * Web DOM button props, `asChild`, `aria-*`, and `onClick` are not supported.
 * Use native `bindtap` / `main-thread:bindtap` and `accessibility-*` props instead.
 * Tap, pressed state, and accessibility defaults come from `@seed-design/lynx-react-action-button`.
 */
export interface FloatingActionButtonRootProps
  extends
    FloatingActionButtonPublicVariantProps,
    Pick<UseActionButtonProps, "disabled">,
    LiquidGlassProps,
    Omit<LynxHostProps<"view">, "bindtap" | "main-thread:bindtap">,
    LynxPressableProps {}

export const FloatingActionButtonRoot = React.forwardRef<unknown, FloatingActionButtonRootProps>(
  (props, ref) => {
    const {
      bindtap,
      "main-thread:bindtap": mainThreadBindtap,
      disabled,
      glassEffect,
      "accessibility-element": accessibilityElementProp,
      "accessibility-role-description": accessibilityRoleDescription = "button",
      "accessibility-traits": accessibilityTraitsProp,
      ...otherProps
    } = props;

    const api = useActionButton({
      disabled,
      bindtap,
      "main-thread:bindtap": mainThreadBindtap,
      "accessibility-element": accessibilityElementProp,
      "accessibility-traits": accessibilityTraitsProp,
    });

    // usePressFeedback owns the press; the headless touch handlers would track an undelayed one.
    const {
      bindtouchstart,
      bindtouchend,
      bindtouchcancel,
      "accessibility-element": accessibilityElement,
      "accessibility-traits": accessibilityTraits,
      ...tapHandlers
    } = api.rootProps;

    const liquidGlass = useLiquidGlass(glassEffect);

    const { pressed, pressTriggerProps, scaleFeedbackTargetProps } = usePressFeedback({
      disabled: !api.interactive,
      scaleFeedback: liquidGlass === null,
    });

    return (
      <FloatingActionButtonRootView
        liquidGlass={liquidGlass}
        {...mergeProps(
          {
            flatten: false,
            "accessibility-element": accessibilityElement,
            "accessibility-role-description": accessibilityRoleDescription,
            "accessibility-traits": accessibilityTraits,
          },
          ref ? { ref } : {},
          scaleFeedbackTargetProps,
          pressTriggerProps,
          tapHandlers,
          otherProps,
        )}
        disabled={api.disabled}
        pressed={pressed}
      />
    );
  },
);

FloatingActionButtonRoot.displayName = "FloatingActionButtonRoot";

////////////////////////////////////////////////////////////////////////////////////

export interface FloatingActionButtonIconProps extends Omit<
  InternalIconProps,
  "deps" | "disableDefaultResize"
> {}

const StyledIcon = withContext<unknown, InternalIconProps>(InternalIcon, "icon");

export const FloatingActionButtonIcon = React.forwardRef<unknown, FloatingActionButtonIconProps>(
  (props, ref) => {
    const { className, ...iconProps } = props;
    const classNames = useClassNames();

    return (
      <StyledIcon
        {...mergeProps({ "accessibility-elements-hidden": true }, ref ? { ref } : {}, iconProps)}
        className={className}
        deps={[classNames.icon]}
        disableDefaultResize={true}
      />
    );
  },
);

FloatingActionButtonIcon.displayName = "FloatingActionButtonIcon";

////////////////////////////////////////////////////////////////////////////////////

export interface FloatingActionButtonLabelProps extends LynxHostProps<"text"> {}

export const FloatingActionButtonLabel = React.forwardRef<unknown, FloatingActionButtonLabelProps>(
  (props, ref) => {
    const { children, className, ...nativeProps } = props;
    const classNames = useClassNames();
    const setLabelWidth = React.useContext(LabelWidthContext);

    if (!setLabelWidth) {
      throw new Error("FloatingActionButtonLabel must be used within FloatingActionButtonRoot.");
    }

    const handleLayoutChange = React.useCallback<NonNullable<LynxTextProps["bindlayoutchange"]>>(
      (event) => {
        "background only";
        const { width, height } = event.detail;
        // An ancestor with `display: none` reports 0×0. Following it would grow the width from 0 when shown again,
        // so keep the last width.
        if (width === 0 && height === 0) return;
        if (!Number.isFinite(width) || width < 0) return;
        // While the label moves (padding and icon transitions on extend/collapse), px rounding makes the reported width jitter.
        // Storing it would change the root width transition's end value and restart it each time, so ignore changes of 1px or less.
        // Store the ceiling so the root never becomes narrower than the label.
        const next = Math.ceil(width);

        setLabelWidth((previous) =>
          previous !== undefined && Math.abs(previous - next) <= 1 ? previous : next,
        );
      },
      [setLabelWidth],
    );

    return (
      <text
        {...mergeProps(
          ref ? { ref: ref as LynxTextRef } : {},
          { bindlayoutchange: handleLayoutChange, "accessibility-elements-hidden": true },
          nativeProps,
        )}
        className={clsx(classNames.label, className)}
      >
        {children}
      </text>
    );
  },
);

FloatingActionButtonLabel.displayName = "FloatingActionButtonLabel";
