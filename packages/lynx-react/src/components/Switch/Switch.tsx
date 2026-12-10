import * as React from "@lynx-js/react";
import clsx from "clsx";

import { switchSeedTagSpec, switchStyle } from "@seed-design/lynx-css/recipes/switch";
import type { SwitchVariantProps } from "@seed-design/lynx-css/recipes/switch";
import { switchmark, switchmarkSeedTagSpec } from "@seed-design/lynx-css/recipes/switchmark";
import type { SwitchmarkVariantProps } from "@seed-design/lynx-css/recipes/switchmark";
import {
  SwitchControl as HeadlessSwitchControl,
  SwitchProvider,
  SwitchThumb as HeadlessSwitchThumb,
  useSwitch,
  useSwitchContext,
  type UseSwitchContext,
  type UseSwitchProps,
} from "@seed-design/lynx-react-switch";

import { splitMultipleVariantsProps } from "../../utils/split-multiple-variants-props";
import type { LynxHostProps, LynxTextRef, LynxViewRef } from "../../types";
import { useScaleFeedback, type ScaleFeedbackTargetProps } from "../../hooks/useScaleFeedback";
import { useShallowMemo } from "../../utils/use-shallow-memo";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";
import { ScaleFeedbackContentContext } from "../../contexts";
import {
  AccessibilityElementScope,
  getAccessibleText,
  useInsideAccessibilityElement,
  useLabelTextAccessibilityProps,
} from "../../utils/accessibility";

/**
 * @platform Lynx
 *
 * Composes the SEED recipe, Scale Feedback, and Label presentation on top of the state, press,
 * and accessibility from `@seed-design/lynx-react-switch`.
 *
 * Unsupported compared to web:
 * - HiddenInput / name / value / required / invalid: Lynx has no native form submission model
 * - focus / focusVisible: Lynx has no keyboard focus concept
 * - onChange (raw DOM event): not meaningful; toggles are exposed only via onCheckedChange
 *
 * Planned once the rootage tokens are extended:
 * - pressed boolean variant: once the switchmark rootage spec adds a pressed state, expose it as a
 *   boolean variant on the switchmark recipe and the Switch component.
 */

interface StyledSwitchContextValue extends UseSwitchContext {
  switchVariantProps: SwitchVariantProps;
  switchmarkVariantProps: SwitchmarkVariantProps;
  scaleFeedbackTargetProps: ScaleFeedbackTargetProps;
}

function isStyledSwitchContext(context: UseSwitchContext): context is StyledSwitchContextValue {
  return "switchmarkVariantProps" in context;
}

/** @internal */
export function useStyledSwitchContext(consumer: string): StyledSwitchContextValue {
  const context = useSwitchContext();

  if (!isStyledSwitchContext(context)) {
    throw new Error(`<${consumer}/> must be rendered inside a styled <SwitchRoot/>.`);
  }

  return context;
}

interface SwitchmarkControlContextValue {
  thumbClassName: string;
  switchmarkVariantProps: SwitchmarkVariantProps;
}

const SwitchmarkControlContext = React.createContext<SwitchmarkControlContextValue | null>(null);

function useSwitchmarkControlContext(consumer: string): SwitchmarkControlContextValue {
  const ctx = React.useContext(SwitchmarkControlContext);

  if (!ctx) {
    throw new Error(`<${consumer}/> must be rendered inside <SwitchControl/>.`);
  }

  return ctx;
}

////////////////////////////////////////////////////////////////////////////////////

export interface SwitchRootProps
  extends
    Omit<SwitchVariantProps, "disabled">,
    Omit<SwitchmarkVariantProps, "size" | "checked" | "disabled">,
    Pick<UseSwitchProps, "checked" | "defaultChecked" | "disabled" | "onCheckedChange">,
    LynxHostProps<"view"> {}

export const SwitchRoot = React.forwardRef<unknown, SwitchRootProps>((props, ref) => {
  const {
    children,
    className,
    bindtap,
    "accessibility-label": accessibilityLabel,
    "main-thread:bindtap": mainThreadBindtap,
    checked,
    defaultChecked,
    disabled = false,
    onCheckedChange,
    ...restProps
  } = props;

  const [
    { switch: switchVariantPropsInput, switchmark: switchmarkVariantPropsInput },
    nativeProps,
  ] = splitMultipleVariantsProps(restProps, { switch: switchStyle, switchmark });

  const switchVariantProps = useShallowMemo(switchVariantPropsInput);
  const switchmarkVariantProps = useShallowMemo(switchmarkVariantPropsInput);
  const insideAccessibilityElement = useInsideAccessibilityElement();
  const resolvedAccessibilityLabel = accessibilityLabel ?? getAccessibleText(children);

  const api = useSwitch({
    checked,
    defaultChecked,
    onCheckedChange,
    disabled,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
  });

  // Scale Feedback owns the Main Thread touch handlers and forwards press state to Background.
  const { bindtouchstart, bindtouchend, bindtouchcancel, ...rootProps } = api.rootProps;

  const accessibilityElement =
    nativeProps["accessibility-element"] ?? rootProps["accessibility-element"];

  if (
    process.env.NODE_ENV !== "production" &&
    !insideAccessibilityElement &&
    accessibilityElement === true &&
    !resolvedAccessibilityLabel
  ) {
    console.warn("SwitchRoot: `accessibility-label` is required when children have no text.");
  }

  const { scaleFeedbackTriggerProps, scaleFeedbackTargetProps } = useScaleFeedback({
    disabled: api.disabled,
    onTouchStart: bindtouchstart,
    onTouchEnd: bindtouchend,
    onTouchCancel: bindtouchcancel,
  });

  const rootClassName = switchStyle({ ...switchVariantProps, disabled: api.disabled }).root;

  const contextValue = React.useMemo<StyledSwitchContextValue>(
    () => ({ ...api, switchVariantProps, switchmarkVariantProps, scaleFeedbackTargetProps }),
    [api, switchVariantProps, switchmarkVariantProps, scaleFeedbackTargetProps],
  );

  return (
    <SwitchProvider value={contextValue}>
      <view
        {...mergeProps(
          ref ? { ref: ref as LynxViewRef } : {},
          seedTagProps(seedTag(switchSeedTagSpec, switchVariantProps)),
          scaleFeedbackTriggerProps,
          rootProps,
          { "accessibility-label": resolvedAccessibilityLabel },
          nativeProps,
        )}
        className={clsx(rootClassName, className)}
      >
        {accessibilityElement ? (
          <AccessibilityElementScope>{children}</AccessibilityElementScope>
        ) : (
          children
        )}
      </view>
    </SwitchProvider>
  );
});

SwitchRoot.displayName = "SwitchRoot";

////////////////////////////////////////////////////////////////////////////////////

export interface SwitchControlProps
  extends Pick<SwitchmarkVariantProps, "tone" | "size">, LynxHostProps<"view"> {}

export const SwitchControl = React.forwardRef<unknown, SwitchControlProps>((props, ref) => {
  const [variantProps, restProps] = switchmark.splitVariantProps(props);
  const { children, className, ...nativeProps } = restProps;
  // Show the state under a headless Root (e.g. List.SwitchItem) too. Use the styled Root's variant
  // defaults and scale target only when present.
  const context = useSwitchContext();
  const styledContext = isStyledSwitchContext(context) ? context : null;
  const hasScaledContent = React.useContext(ScaleFeedbackContentContext);

  const switchmarkVariantProps: SwitchmarkVariantProps = {
    ...styledContext?.switchmarkVariantProps,
    ...variantProps,
    checked: context.checked,
    disabled: context.disabled,
  };

  const classes = switchmark(switchmarkVariantProps);

  return (
    <SwitchmarkControlContext.Provider
      value={{ thumbClassName: classes.thumb, switchmarkVariantProps }}
    >
      <HeadlessSwitchControl
        {...mergeProps(
          {
            flatten: false,
            ...seedTagProps(seedTag(switchmarkSeedTagSpec, switchmarkVariantProps)),
          },
          ref ? { ref: ref as LynxViewRef } : {},
          !hasScaledContent ? (styledContext?.scaleFeedbackTargetProps ?? {}) : {},
          nativeProps,
        )}
        className={clsx(classes.root, className)}
      >
        {children}
      </HeadlessSwitchControl>
    </SwitchmarkControlContext.Provider>
  );
});

SwitchControl.displayName = "SwitchControl";

////////////////////////////////////////////////////////////////////////////////////

export interface SwitchThumbProps extends LynxHostProps<"view"> {}

export const SwitchThumb = React.forwardRef<unknown, SwitchThumbProps>((props, ref) => {
  const { className, ...nativeProps } = props;
  const { thumbClassName } = useSwitchmarkControlContext("SwitchThumb");

  return (
    <HeadlessSwitchThumb
      {...mergeProps(ref ? { ref: ref as LynxViewRef } : {}, nativeProps)}
      className={clsx(thumbClassName, className)}
    />
  );
});

SwitchThumb.displayName = "SwitchThumb";

////////////////////////////////////////////////////////////////////////////////////

export interface SwitchLabelProps extends LynxHostProps<"text"> {}

export const SwitchLabel = React.forwardRef<unknown, SwitchLabelProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const context = useStyledSwitchContext("SwitchLabel");
  const labelAccessibilityProps = useLabelTextAccessibilityProps();

  const labelClassName = switchStyle({
    ...context.switchVariantProps,
    disabled: context.disabled,
  }).label;

  return (
    <text
      {...mergeProps(labelAccessibilityProps, ref ? { ref: ref as LynxTextRef } : {}, nativeProps)}
      className={clsx(labelClassName, className)}
    >
      {children}
    </text>
  );
});

SwitchLabel.displayName = "SwitchLabel";
