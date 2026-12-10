import * as React from "@lynx-js/react";
import { isValidElement, type ReactElement } from "@lynx-js/react";
import clsx from "clsx";

import { radio, radioSeedTagSpec } from "@seed-design/lynx-css/recipes/radio";
import type { RadioVariantProps } from "@seed-design/lynx-css/recipes/radio";
import { radiomark, radiomarkSeedTagSpec } from "@seed-design/lynx-css/recipes/radiomark";
import type { RadiomarkVariantProps } from "@seed-design/lynx-css/recipes/radiomark";
import { radioGroup, radioGroupSeedTagSpec } from "@seed-design/lynx-css/recipes/radio-group";
import {
  RadioGroupItemControl as HeadlessRadioGroupItemControl,
  RadioGroupItemProvider,
  useRadioGroupItem,
  useRadioGroupItemContext,
  type UseRadioGroupItemContext,
  type UseRadioGroupItemProps,
} from "@seed-design/lynx-react-radio-group";

import { ScaleFeedbackContentContext } from "../../contexts";
import { usePressFeedback } from "../../hooks/usePressFeedback";
import { type ScaleFeedbackTargetProps } from "../../hooks/useScaleFeedback";
import type { LynxHostProps, LynxIconElementProps, LynxTextRef, LynxViewRef } from "../../types";
import { splitMultipleVariantsProps } from "../../utils/split-multiple-variants-props";
import { InternalIcon } from "../Icon/Icon";
import { useShallowMemo } from "../../utils/use-shallow-memo";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";
import {
  AccessibilityElementScope,
  getAccessibleText,
  useInsideAccessibilityElement,
  useLabelTextAccessibilityProps,
} from "../../utils/accessibility";

/**
 * @platform Lynx
 *
 * Assembles the SEED recipe, Scale Feedback, and Indicator/Label presentation on top of the selection,
 * press, and accessibility of `@seed-design/lynx-react-radio-group`. Selection state comes from
 * `RadioGroupField.Root` or `RadioGroup.Root` from `@seed-design/lynx-react-radio-group`.
 *
 * Unsupported compared to web:
 * - HiddenInput / name / form: Lynx has no native form submission model
 * - focus / focusVisible: Lynx has no keyboard focus
 * - onChange (raw DOM event): not applicable; selection is exposed only through onValueChange
 *
 * Indicator takes a monochrome icon component from `@karrotmarket/lynx-monochrome-icon`.
 * It renders as `<image tint-color=...>`, so the `useIconColor` hook syncs the recipe's
 * `color` token to `tint-color`.
 */

type RadioItemVariantProps = Pick<RadioVariantProps, "weight" | "size">;
type RadiomarkItemVariantProps = Pick<RadiomarkVariantProps, "tone" | "size">;

interface StyledRadioGroupItemContextValue extends UseRadioGroupItemContext {
  radioVariantProps: RadioItemVariantProps;
  radiomarkVariantProps: RadiomarkItemVariantProps;
  scaleFeedbackTargetProps: ScaleFeedbackTargetProps;
}

function isStyledRadioGroupItemContext(
  context: UseRadioGroupItemContext,
): context is StyledRadioGroupItemContextValue {
  return "radiomarkVariantProps" in context;
}

export function useStyledRadioGroupItemContext(consumer: string): StyledRadioGroupItemContextValue {
  const context = useRadioGroupItemContext();

  if (!isStyledRadioGroupItemContext(context)) {
    throw new Error(`<${consumer}/> must be rendered inside a styled <RadioGroupItem/>.`);
  }

  return context;
}

interface RadiomarkControlContextValue {
  iconClassName: string;
  radiomarkVariantProps: RadiomarkVariantProps;
}

const RadiomarkControlContext = React.createContext<RadiomarkControlContextValue | null>(null);

function useRadiomarkControlContext(consumer: string): RadiomarkControlContextValue {
  const ctx = React.useContext(RadiomarkControlContext);

  if (!ctx) {
    throw new Error(`<${consumer}/> must be rendered inside <RadioGroupItemControl/>.`);
  }

  return ctx;
}

////////////////////////////////////////////////////////////////////////////////////

export interface RadioGroupRootProps extends LynxHostProps<"view"> {}

/**
 * `radioGroup` recipe view that lays out Items. It owns no selection state, so use it inside
 * `RadioGroupField.Root` or the headless `RadioGroup.Root`.
 */
export const RadioGroupRoot = React.forwardRef<unknown, RadioGroupRootProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;

  return (
    <view
      {...mergeProps(
        { "accessibility-element": false, ...seedTagProps(seedTag(radioGroupSeedTagSpec)) },
        ref ? { ref: ref as LynxViewRef } : {},
        nativeProps,
      )}
      className={clsx(radioGroup().root, className)}
    >
      {children}
    </view>
  );
});

RadioGroupRoot.displayName = "RadioGroupRoot";

////////////////////////////////////////////////////////////////////////////////////

export interface RadioGroupItemProps
  extends
    RadioItemVariantProps,
    RadiomarkItemVariantProps,
    Pick<UseRadioGroupItemProps, "value" | "disabled">,
    LynxHostProps<"view"> {}

export const RadioGroupItem = React.forwardRef<unknown, RadioGroupItemProps>((props, ref) => {
  const {
    value,
    disabled,
    children,
    className,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    ...restProps
  } = props;

  const [{ radio: radioVariantPropsInput, radiomark: radiomarkVariantPropsInput }, nativeProps] =
    splitMultipleVariantsProps(restProps, { radio, radiomark });

  const radioVariantProps = useShallowMemo(radioVariantPropsInput);
  const radiomarkVariantProps = useShallowMemo(radiomarkVariantPropsInput);

  const api = useRadioGroupItem({
    value,
    disabled,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
  });

  const insideAccessibilityElement = useInsideAccessibilityElement();
  const accessibilityLabel = nativeProps["accessibility-label"] ?? getAccessibleText(children);

  if (
    process.env.NODE_ENV !== "production" &&
    !insideAccessibilityElement &&
    (nativeProps["accessibility-element"] ?? api.itemProps["accessibility-element"]) &&
    !accessibilityLabel
  ) {
    console.warn("RadioGroupItem: `accessibility-label` is required when children have no text.");
  }

  // usePressFeedback owns the press; the headless touch handlers would track an undelayed one.
  const { bindtouchstart, bindtouchend, bindtouchcancel, ...itemProps } = api.itemProps;

  const { pressed, pressTriggerProps, scaleFeedbackTargetProps } = usePressFeedback({
    disabled: api.disabled,
  });

  const rootClassName = radio({ ...radioVariantProps, disabled: api.disabled }).root;

  const contextValue = React.useMemo<StyledRadioGroupItemContextValue>(
    () => ({ ...api, pressed, radioVariantProps, radiomarkVariantProps, scaleFeedbackTargetProps }),
    [api, pressed, radioVariantProps, radiomarkVariantProps, scaleFeedbackTargetProps],
  );

  return (
    <RadioGroupItemProvider value={contextValue}>
      <view
        {...mergeProps(
          ref ? { ref: ref as LynxViewRef } : {},
          seedTagProps(seedTag(radioSeedTagSpec, radioVariantProps)),
          pressTriggerProps,
          itemProps,
          { "accessibility-label": accessibilityLabel },
          nativeProps,
        )}
        className={clsx(rootClassName, className)}
      >
        <AccessibilityElementScope>{children}</AccessibilityElementScope>
      </view>
    </RadioGroupItemProvider>
  );
});

RadioGroupItem.displayName = "RadioGroupItem";

////////////////////////////////////////////////////////////////////////////////////

export interface RadioGroupItemControlProps
  extends RadiomarkItemVariantProps, LynxHostProps<"view"> {}

export const RadioGroupItemControl = React.forwardRef<unknown, RadioGroupItemControlProps>(
  (props, ref) => {
    const [variantProps, restProps] = radiomark.splitVariantProps(props);
    const { children, className, ...nativeProps } = restProps;
    // Shows state under a headless Item too (e.g. List.RadioItem). The styled Item's variant
    // defaults and scale target are used only when present.
    const itemContext = useRadioGroupItemContext();
    const styledContext = isStyledRadioGroupItemContext(itemContext) ? itemContext : null;
    const hasScaledContent = React.useContext(ScaleFeedbackContentContext);

    const radiomarkVariantProps: RadiomarkVariantProps = {
      ...styledContext?.radiomarkVariantProps,
      ...variantProps,
      checked: itemContext.checked,
      disabled: itemContext.disabled,
      pressed: itemContext.pressed,
    };

    const classes = radiomark(radiomarkVariantProps);

    const controlClassName = styledContext
      ? radio({ ...styledContext.radioVariantProps }).control
      : undefined;

    return (
      <RadiomarkControlContext.Provider
        value={{ iconClassName: classes.icon, radiomarkVariantProps }}
      >
        <HeadlessRadioGroupItemControl
          {...mergeProps(
            !hasScaledContent ? { flatten: false } : {},
            seedTagProps(seedTag(radiomarkSeedTagSpec, radiomarkVariantProps)),
            ref ? { ref: ref as LynxViewRef } : {},
            !hasScaledContent ? (styledContext?.scaleFeedbackTargetProps ?? {}) : {},
            nativeProps,
          )}
          className={clsx(classes.root, controlClassName, className)}
        >
          {children}
        </HeadlessRadioGroupItemControl>
      </RadiomarkControlContext.Provider>
    );
  },
);

RadioGroupItemControl.displayName = "RadioGroupItemControl";

////////////////////////////////////////////////////////////////////////////////////

export interface RadioGroupItemIndicatorProps extends Omit<LynxHostProps<"view">, "children"> {
  /** Icon rendered when not checked. Optional — falls back to default `<view>` dot when omitted. */
  unchecked?: ReactElement<LynxIconElementProps>;
  /** Icon rendered when the item is checked. Optional — falls back to default `<view>` dot when omitted. */
  checked?: ReactElement<LynxIconElementProps>;
}

export function RadioGroupItemIndicator(props: RadioGroupItemIndicatorProps) {
  const { unchecked, checked: checkedIcon, className, ...nativeProps } = props;
  const itemContext = useRadioGroupItemContext();

  const { iconClassName, radiomarkVariantProps } =
    useRadiomarkControlContext("RadioGroupItemIndicator");

  const icon = itemContext.checked ? checkedIcon : unchecked;

  // Without a custom icon, a default `<view>` draws the dot: the radiomark.icon recipe applies
  // borderRadius/backgroundColor/width/height, matching the web RadioGroup's default `<svg><circle/></svg>`.
  if (!icon || !isValidElement<LynxIconElementProps>(icon)) {
    return <view {...nativeProps} className={clsx(iconClassName, className)} />;
  }

  return (
    <InternalIcon
      {...nativeProps}
      icon={icon}
      className={clsx(iconClassName, className)}
      deps={[
        itemContext.checked,
        itemContext.disabled,
        itemContext.pressed,
        radiomarkVariantProps.tone,
        radiomarkVariantProps.size,
      ]}
    />
  );
}

RadioGroupItemIndicator.displayName = "RadioGroupItemIndicator";

////////////////////////////////////////////////////////////////////////////////////

export interface RadioGroupItemLabelProps extends LynxHostProps<"text"> {}

export const RadioGroupItemLabel = React.forwardRef<unknown, RadioGroupItemLabelProps>(
  (props, ref) => {
    const { children, className, ...nativeProps } = props;
    const itemContext = useStyledRadioGroupItemContext("RadioGroupItemLabel");
    const labelAccessibilityProps = useLabelTextAccessibilityProps();

    const labelClassName = radio({
      ...itemContext.radioVariantProps,
      disabled: itemContext.disabled,
    }).label;

    return (
      <text
        {...mergeProps(
          labelAccessibilityProps,
          ref ? { ref: ref as LynxTextRef } : {},
          nativeProps,
        )}
        className={clsx(labelClassName, className)}
      >
        {children}
      </text>
    );
  },
);

RadioGroupItemLabel.displayName = "RadioGroupItemLabel";
