import * as React from "@lynx-js/react";
import clsx from "clsx";

import {
  chip,
  chipSeedTagSpec,
  glassTint as chipGlassTint,
  type ChipVariantProps,
} from "@seed-design/lynx-css/recipes/chip";
import { useCheckbox, type UseCheckboxProps } from "@seed-design/lynx-react-checkbox";
import {
  RadioGroupRoot as HeadlessRadioGroupRoot,
  useRadioGroupItem,
  type UseRadioGroupProps,
} from "@seed-design/lynx-react-radio-group";

import { usePressTap } from "../../hooks/usePressTap";
import { useScaleFeedback } from "../../hooks/useScaleFeedback";
import type { LynxHostProps, LynxTextRef, LynxViewRef } from "../../types";
import {
  AccessibilityElementScope,
  getAccessibleText,
  useInsideAccessibilityElement,
  useLabelTextAccessibilityProps,
} from "../../utils/accessibility";
import { createSlotRecipeContext } from "../../utils/create-slot-recipe-context";
import {
  IconRequired,
  IconSlotProvider,
  PrefixIcon,
  SuffixIcon,
  type PrefixIconProps,
  type SuffixIconProps,
} from "../Icon/Icon";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";
import { capitalize } from "../../utils/resolve-recipe-token";
import {
  LiquidGlassView,
  useLiquidGlass,
  withGlassVariants,
  type ActiveLiquidGlass,
  type LiquidGlassProps,
} from "../private/LiquidGlass";

const { ClassNamesProvider, useClassNames } = createSlotRecipeContext(chip);

type ChipPublicVariantProps = Omit<ChipVariantProps, "selected" | "pressed" | "glass">;

interface ChipRootViewProps
  extends Omit<ChipVariantProps, "glass">, Omit<LynxHostProps<"view">, keyof ChipVariantProps> {
  liquidGlass: ActiveLiquidGlass | null;
}

/** The recipe's root background for these variants. Disabled only lowers the opacity. */
function getChipGlassTint({ variant = "solid", selected, pressed }: ChipVariantProps) {
  const states = chipGlassTint[`variant${capitalize(variant)}`];
  if (selected) return pressed ? states.selectedPressed : states.selected;
  return pressed ? states.pressed : states.enabled;
}

const ChipRootView = React.forwardRef<unknown, ChipRootViewProps>((props, ref) => {
  const { liquidGlass, ...restProps } = props;
  const [splitVariantProps, otherProps] = chip.splitVariantProps(restProps);
  const variantProps = withGlassVariants(splitVariantProps, liquidGlass);
  const classes = chip(variantProps);
  const { children, className, ...nativeProps } = otherProps;
  const tagProps = seedTagProps(seedTag(chipSeedTagSpec, variantProps));

  const iconSlotContextValue = React.useMemo(
    () => ({
      classNames: {
        icon: classes.icon,
        prefixIcon: classes.prefixIcon,
        suffixIcon: classes.suffixIcon,
      },
      deps: [
        variantProps.variant,
        variantProps.size,
        variantProps.layout,
        variantProps.selected,
        variantProps.pressed,
        variantProps.disabled,
      ],
    }),
    [
      classes.icon,
      classes.prefixIcon,
      classes.suffixIcon,
      variantProps.variant,
      variantProps.size,
      variantProps.layout,
      variantProps.selected,
      variantProps.pressed,
      variantProps.disabled,
    ],
  );

  return (
    <ClassNamesProvider value={classes}>
      <IconSlotProvider value={iconSlotContextValue}>
        <IconRequired enabled={variantProps.layout === "iconOnly"}>
          {liquidGlass ? (
            <LiquidGlassView
              {...mergeProps(ref ? { ref } : {}, tagProps, nativeProps)}
              glass={liquidGlass}
              disabled={variantProps.disabled ?? false}
              tint={getChipGlassTint(variantProps)}
              className={clsx(classes.root, className)}
            >
              {children}
            </LiquidGlassView>
          ) : (
            <view
              {...mergeProps(ref ? { ref: ref as LynxViewRef } : {}, tagProps, nativeProps)}
              className={clsx(classes.root, className)}
            >
              {children}
            </view>
          )}
        </IconRequired>
      </IconSlotProvider>
    </ClassNamesProvider>
  );
});

ChipRootView.displayName = "ChipRootView";

////////////////////////////////////////////////////////////////////////////////////

/**
 * @platform Lynx
 *
 * Unsupported compared to web:
 * - HTML button attributes and native form submission
 * - keyboard focus / focusVisible
 * - `asChild`
 */
export interface ChipButtonProps
  extends
    ChipPublicVariantProps,
    LiquidGlassProps,
    Omit<LynxHostProps<"view">, keyof ChipPublicVariantProps> {
  disabled?: boolean;
}

export const ChipButton = React.forwardRef<unknown, ChipButtonProps>((props, ref) => {
  const {
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    disabled = false,
    glassEffect,
    "accessibility-element": accessibilityElementProp,
    "accessibility-label": accessibilityLabelProp,
    children,
    ...restProps
  } = props;

  const insideAccessibilityElement = useInsideAccessibilityElement();
  const accessibilityElement = accessibilityElementProp ?? !insideAccessibilityElement;

  const accessibilityLabel =
    accessibilityLabelProp ??
    (insideAccessibilityElement ? undefined : getAccessibleText(children));

  const { pressed, bindtouchstart, bindtouchend, bindtouchcancel, ...pressHandlers } = usePressTap({
    disabled,
    onTap: bindtap,
    mainThreadOnTap: mainThreadBindtap,
  });

  const liquidGlass = useLiquidGlass(glassEffect);

  const { scaleFeedbackTriggerProps, scaleFeedbackTargetProps } = useScaleFeedback({
    disabled: disabled || liquidGlass !== null,
    onTouchStart: bindtouchstart,
    onTouchEnd: bindtouchend,
    onTouchCancel: bindtouchcancel,
  });

  if (
    process.env.NODE_ENV !== "production" &&
    !insideAccessibilityElement &&
    accessibilityElement &&
    !accessibilityLabel
  ) {
    console.warn("ChipButton: `accessibility-label` is required when children have no text.");
  }

  return (
    <ChipRootView
      liquidGlass={liquidGlass}
      {...mergeProps(
        {
          disabled,
          selected: false,
          pressed,
          flatten: false,
          "accessibility-element": accessibilityElement,
          "accessibility-label": accessibilityLabel || undefined,
          "accessibility-role-description": "button",
          "accessibility-traits": disabled ? ("disabled" as const) : undefined,
        },
        scaleFeedbackTargetProps,
        scaleFeedbackTriggerProps,
        pressHandlers,
        restProps,
        ref ? { ref } : {},
      )}
    >
      {accessibilityElement ? (
        <AccessibilityElementScope>{children}</AccessibilityElementScope>
      ) : (
        children
      )}
    </ChipRootView>
  );
});

ChipButton.displayName = "ChipButton";

////////////////////////////////////////////////////////////////////////////////////

/**
 * @platform Lynx
 *
 * Composes the chip recipe on top of the checked state, press, and accessibility from
 * `@seed-design/lynx-react-checkbox`.
 *
 * Unsupported compared to web:
 * - HiddenInput / inputProps / name / value: Lynx has no HTML form submission model
 * - raw DOM `onChange`: replaced by `onCheckedChange`
 * - `indeterminate`: the chip recipe has no partially checked appearance
 */
export interface ChipToggleProps
  extends
    ChipButtonProps,
    Pick<UseCheckboxProps, "checked" | "defaultChecked" | "onCheckedChange"> {}

export const ChipToggle = React.forwardRef<unknown, ChipToggleProps>((props, ref) => {
  const {
    checked,
    defaultChecked,
    onCheckedChange,
    disabled = false,
    glassEffect,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "accessibility-element": accessibilityElement,
    "accessibility-label": accessibilityLabelProp,
    "accessibility-role-description": accessibilityRoleDescription,
    "accessibility-traits": accessibilityTraits,
    "accessibility-value": accessibilityValue,
    children,
    ...restProps
  } = props;

  const insideAccessibilityElement = useInsideAccessibilityElement();

  const accessibilityLabel =
    accessibilityLabelProp ??
    (insideAccessibilityElement ? undefined : getAccessibleText(children));

  const api = useCheckbox({
    checked,
    defaultChecked,
    onCheckedChange,
    disabled,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "accessibility-element": accessibilityElement ?? !insideAccessibilityElement,
    "accessibility-role-description": accessibilityRoleDescription,
    "accessibility-traits": accessibilityTraits,
    "accessibility-value": accessibilityValue,
  });

  // Scale Feedback owns the Main Thread touch handlers and forwards press state to Background.
  const { bindtouchstart, bindtouchend, bindtouchcancel, ...rootProps } = api.rootProps;
  const liquidGlass = useLiquidGlass(glassEffect);

  const { scaleFeedbackTriggerProps, scaleFeedbackTargetProps } = useScaleFeedback({
    disabled: disabled || liquidGlass !== null,
    onTouchStart: bindtouchstart,
    onTouchEnd: bindtouchend,
    onTouchCancel: bindtouchcancel,
  });

  if (
    process.env.NODE_ENV !== "production" &&
    !insideAccessibilityElement &&
    rootProps["accessibility-element"] &&
    !accessibilityLabel
  ) {
    console.warn("ChipToggle: `accessibility-label` is required when children have no text.");
  }

  return (
    <ChipRootView
      liquidGlass={liquidGlass}
      {...mergeProps(
        {
          disabled,
          selected: api.checked,
          pressed: api.pressed,
          flatten: false,
          "accessibility-label": accessibilityLabel || undefined,
        },
        scaleFeedbackTargetProps,
        scaleFeedbackTriggerProps,
        rootProps,
        restProps,
        ref ? { ref } : {},
      )}
    >
      {rootProps["accessibility-element"] ? (
        <AccessibilityElementScope>{children}</AccessibilityElementScope>
      ) : (
        children
      )}
    </ChipRootView>
  );
});

ChipToggle.displayName = "ChipToggle";

////////////////////////////////////////////////////////////////////////////////////

/**
 * @platform Lynx
 *
 * Root from `@seed-design/lynx-react-radio-group`. Provides the single selected value and
 * `radiogroup` accessibility semantics, with no styles.
 *
 * Unsupported compared to web:
 * - name / form / required: Lynx has no HTML form submission model
 * - `invalid`: the chip recipe has no error appearance
 */
export interface ChipRadioRootProps
  extends
    Omit<UseRadioGroupProps, "invalid">,
    Omit<LynxHostProps<"view">, keyof UseRadioGroupProps> {}

export const ChipRadioRoot = React.forwardRef<unknown, ChipRadioRootProps>((props, ref) => {
  const { children, ...otherProps } = props;

  return (
    <HeadlessRadioGroupRoot
      {...(ref ? { ref } : {})}
      {...mergeProps({ "accessibility-element": false }, otherProps)}
    >
      {children}
    </HeadlessRadioGroupRoot>
  );
});

ChipRadioRoot.displayName = "ChipRadioRoot";

/**
 * @platform Lynx
 *
 * Composes the chip recipe on top of the Item selection, press, and accessibility from
 * `@seed-design/lynx-react-radio-group`. Render only inside `Chip.RadioRoot`.
 *
 * Unsupported compared to web:
 * - HiddenInput / inputProps: Lynx has no HTML form submission model
 * - raw DOM `onChange`: replaced by `onValueChange` on `Chip.RadioRoot`
 */
export interface ChipRadioItemProps extends ChipButtonProps {
  value: string;
}

export const ChipRadioItem = React.forwardRef<unknown, ChipRadioItemProps>((props, ref) => {
  const {
    value,
    disabled,
    glassEffect,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "accessibility-element": accessibilityElement,
    "accessibility-label": accessibilityLabelProp,
    "accessibility-role-description": accessibilityRoleDescription,
    "accessibility-traits": accessibilityTraits,
    "accessibility-value": accessibilityValue,
    children,
    ...restProps
  } = props;

  const insideAccessibilityElement = useInsideAccessibilityElement();

  const accessibilityLabel =
    accessibilityLabelProp ??
    (insideAccessibilityElement ? undefined : getAccessibleText(children));

  const api = useRadioGroupItem({
    value,
    disabled,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "accessibility-element": accessibilityElement ?? !insideAccessibilityElement,
    "accessibility-role-description": accessibilityRoleDescription,
    "accessibility-traits": accessibilityTraits,
    "accessibility-value": accessibilityValue,
  });

  // Scale Feedback owns the Main Thread touch handlers and forwards press state to Background.
  const { bindtouchstart, bindtouchend, bindtouchcancel, ...itemProps } = api.itemProps;
  const liquidGlass = useLiquidGlass(glassEffect);

  const { scaleFeedbackTriggerProps, scaleFeedbackTargetProps } = useScaleFeedback({
    disabled: api.disabled || liquidGlass !== null,
    onTouchStart: bindtouchstart,
    onTouchEnd: bindtouchend,
    onTouchCancel: bindtouchcancel,
  });

  if (
    process.env.NODE_ENV !== "production" &&
    !insideAccessibilityElement &&
    itemProps["accessibility-element"] &&
    !accessibilityLabel
  ) {
    console.warn("ChipRadioItem: `accessibility-label` is required when children have no text.");
  }

  return (
    <ChipRootView
      liquidGlass={liquidGlass}
      {...mergeProps(
        {
          disabled: api.disabled,
          selected: api.checked,
          pressed: api.pressed,
          flatten: false,
          "accessibility-label": accessibilityLabel || undefined,
        },
        scaleFeedbackTargetProps,
        scaleFeedbackTriggerProps,
        itemProps,
        restProps,
        ref ? { ref } : {},
      )}
    >
      {itemProps["accessibility-element"] ? (
        <AccessibilityElementScope>{children}</AccessibilityElementScope>
      ) : (
        children
      )}
    </ChipRootView>
  );
});

ChipRadioItem.displayName = "ChipRadioItem";

////////////////////////////////////////////////////////////////////////////////////

export interface ChipLabelProps extends LynxHostProps<"text"> {}

export const ChipLabel = React.forwardRef<unknown, ChipLabelProps>((props, ref) => {
  const classes = useClassNames();
  const { children, className, ...nativeProps } = props;
  const labelAccessibilityProps = useLabelTextAccessibilityProps();

  return (
    <text
      {...mergeProps(ref ? { ref: ref as LynxTextRef } : {}, labelAccessibilityProps, nativeProps)}
      className={clsx(classes.label, className)}
    >
      {children}
    </text>
  );
});

ChipLabel.displayName = "ChipLabel";

export interface ChipPrefixIconProps extends PrefixIconProps {}

export const ChipPrefixIcon = React.forwardRef<unknown, ChipPrefixIconProps>((props, ref) => (
  <PrefixIcon {...mergeProps(props, ref ? { ref } : {})} />
));

ChipPrefixIcon.displayName = "ChipPrefixIcon";

export interface ChipPrefixAvatarProps extends LynxHostProps<"view"> {}

export const ChipPrefixAvatar = React.forwardRef<unknown, ChipPrefixAvatarProps>((props, ref) => {
  const classes = useClassNames();
  const { children, className, ...nativeProps } = props;

  return (
    <view
      {...mergeProps(ref ? { ref: ref as LynxViewRef } : {}, nativeProps)}
      className={clsx(classes.prefixAvatar, className)}
    >
      {children}
    </view>
  );
});

ChipPrefixAvatar.displayName = "ChipPrefixAvatar";

export interface ChipSuffixIconProps extends SuffixIconProps {}

export const ChipSuffixIcon = React.forwardRef<unknown, ChipSuffixIconProps>((props, ref) => (
  <SuffixIcon {...mergeProps(props, ref ? { ref } : {})} />
));

ChipSuffixIcon.displayName = "ChipSuffixIcon";
