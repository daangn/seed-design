import * as React from "@lynx-js/react";
import { isValidElement, type ReactElement } from "@lynx-js/react";
import clsx from "clsx";

import { checkbox, checkboxSeedTagSpec } from "@seed-design/lynx-css/recipes/checkbox";
import type { CheckboxVariantProps } from "@seed-design/lynx-css/recipes/checkbox";
import { checkmark, checkmarkSeedTagSpec } from "@seed-design/lynx-css/recipes/checkmark";
import type { CheckmarkVariantProps } from "@seed-design/lynx-css/recipes/checkmark";
import {
  checkboxGroup,
  checkboxGroupSeedTagSpec,
} from "@seed-design/lynx-css/recipes/checkbox-group";
import {
  CheckboxProvider,
  CheckboxControl as HeadlessCheckboxControl,
  useCheckbox,
  useCheckboxContext,
  type UseCheckboxProps,
  type UseCheckboxReturn,
} from "@seed-design/lynx-react-checkbox";

import { ScaleFeedbackContentContext } from "../../contexts";
import { type ScaleFeedbackTargetProps } from "../../hooks/useScaleFeedback";
import { useScaleFeedbackTarget } from "@seed-design/lynx-react-scale-feedback";
import { inheritField } from "@seed-design/headless-core";
import { useFieldContext } from "@seed-design/lynx-react-field";
import type { LynxHostProps, LynxIconElementProps, LynxTextRef, LynxViewRef } from "../../types";
import {
  AccessibilityElementScope,
  getAccessibleText,
  useInsideAccessibilityElement,
  useLabelTextAccessibilityProps,
} from "../../utils/accessibility";
import { splitMultipleVariantsProps } from "../../utils/split-multiple-variants-props";
import { InternalIcon } from "../Icon/Icon";
import { useShallowMemo } from "../../utils/use-shallow-memo";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";

/**
 * @platform Lynx
 *
 * Composes the SEED recipe, scale feedback, icon, and Label presentation on top of the state,
 * press, and accessibility from `@seed-design/lynx-react-checkbox`. The pressed color follows the
 * Main Thread press decision through the recipe's `pressed` variant.
 *
 * Unsupported compared to web:
 * - HiddenInput / name / value / required / invalid: Lynx has no native form submission model
 * - focus / focusVisible: Lynx has no keyboard focus concept
 * - onChange (raw DOM event): not meaningful; toggles are exposed only via onCheckedChange
 * - weight="default" | "stronger" compatibility mapping: new Lynx component, so only
 *   "regular" | "bold" are exposed from the start
 * - Indicator ref: a function component that renders an `<image>` icon, so it takes no ref
 *
 * Indicator takes a monochrome icon component from `@karrotmarket/lynx-monochrome-icon`.
 * It renders as `<image tint-color=...>`, so the `useIconColor` hook syncs the recipe's `color`
 * token to `tint-color`. Raw SVG injection is out of scope for Lynx.
 */

interface StyledCheckboxContextValue extends UseCheckboxReturn {
  checkboxVariantProps: CheckboxVariantProps;
  checkmarkVariantProps: CheckmarkVariantProps;
  scaleFeedbackTargetProps: ScaleFeedbackTargetProps;
}

function isStyledCheckboxContext(
  context: UseCheckboxReturn | null,
): context is StyledCheckboxContextValue {
  return context !== null && "checkmarkVariantProps" in context;
}

export function useStyledCheckboxContext(consumer: string): StyledCheckboxContextValue {
  const context = useCheckboxContext({ strict: false });

  if (!isStyledCheckboxContext(context)) {
    throw new Error(`<${consumer}/> must be rendered inside a styled <CheckboxRoot/>.`);
  }

  return context;
}

interface CheckmarkControlContextValue {
  iconClassName: string;
  checkmarkVariantProps: CheckmarkVariantProps;
}

const CheckmarkControlContext = React.createContext<CheckmarkControlContextValue | null>(null);

function useCheckmarkControlContext(consumer: string): CheckmarkControlContextValue {
  const ctx = React.useContext(CheckmarkControlContext);

  if (!ctx) {
    throw new Error(`<${consumer}/> must be rendered inside <CheckboxControl/>.`);
  }

  return ctx;
}

////////////////////////////////////////////////////////////////////////////////////

export interface CheckboxRootProps
  extends
    Omit<CheckboxVariantProps, "pressed">,
    Omit<CheckmarkVariantProps, "size" | "checked" | "disabled" | "indeterminate">,
    Pick<
      UseCheckboxProps,
      "checked" | "defaultChecked" | "indeterminate" | "disabled" | "onCheckedChange"
    >,
    LynxHostProps<"view"> {}

export const CheckboxRoot = React.forwardRef<unknown, CheckboxRootProps>((props, ref) => {
  const {
    children,
    className,
    bindtap,
    "accessibility-label": accessibilityLabel,
    "main-thread:bindtap": mainThreadBindtap,
    checked,
    defaultChecked,
    indeterminate,
    disabled = false,
    onCheckedChange,
    ...restProps
  } = props;

  const [
    { checkbox: checkboxVariantPropsInput, checkmark: checkmarkVariantPropsInput },
    nativeProps,
  ] = splitMultipleVariantsProps(restProps, { checkbox, checkmark });

  const checkboxVariantProps = useShallowMemo(checkboxVariantPropsInput);
  const checkmarkVariantProps = useShallowMemo(checkmarkVariantPropsInput);
  const insideAccessibilityElement = useInsideAccessibilityElement();
  const resolvedAccessibilityLabel = accessibilityLabel ?? getAccessibleText(children);

  // `useCheckbox` resolves the same value, but Scale Feedback must exist before the press hook.
  const fieldDisabled = inheritField(useFieldContext({ strict: false }), { disabled }).disabled;

  const { scaleFeedbackTargetProps, mainThreadOnPressedChange } = useScaleFeedbackTarget({
    disabled: fieldDisabled,
  });

  const api = useCheckbox({
    checked,
    defaultChecked,
    onCheckedChange,
    indeterminate,
    disabled,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    mainThreadOnPressedChange,
  });

  const { rootProps } = api;

  const accessibilityElement =
    nativeProps["accessibility-element"] ?? rootProps["accessibility-element"];

  if (
    process.env.NODE_ENV !== "production" &&
    !insideAccessibilityElement &&
    accessibilityElement === true &&
    !resolvedAccessibilityLabel
  ) {
    console.warn("CheckboxRoot: `accessibility-label` is required when children have no text.");
  }

  const rootClassName = checkbox({
    ...checkboxVariantProps,
    disabled: api.disabled,
    pressed: api.pressed && !api.disabled,
  }).root;

  const contextValue = React.useMemo<StyledCheckboxContextValue>(
    () => ({ ...api, checkboxVariantProps, checkmarkVariantProps, scaleFeedbackTargetProps }),
    [api, checkboxVariantProps, checkmarkVariantProps, scaleFeedbackTargetProps],
  );

  return (
    <CheckboxProvider value={contextValue}>
      <view
        {...mergeProps(
          ref ? { ref: ref as LynxViewRef } : {},
          rootProps,
          {
            flatten: false,
            "accessibility-label": resolvedAccessibilityLabel,
            ...seedTagProps(seedTag(checkboxSeedTagSpec, checkboxVariantProps)),
          },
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
    </CheckboxProvider>
  );
});

CheckboxRoot.displayName = "CheckboxRoot";

////////////////////////////////////////////////////////////////////////////////////

export interface CheckboxControlProps
  extends Pick<CheckmarkVariantProps, "tone" | "variant" | "size">, LynxHostProps<"view"> {}

export const CheckboxControl = React.forwardRef<unknown, CheckboxControlProps>((props, ref) => {
  const [variantProps, restProps] = checkmark.splitVariantProps(props);
  const { children, className, ...nativeProps } = restProps;
  // Shows state under a headless Root as well (e.g. List.CheckboxItem). The styled Root's variant
  // defaults and scale target are used only when present.
  const context = useCheckboxContext();
  const styledContext = isStyledCheckboxContext(context) ? context : null;
  const hasScaledContent = React.useContext(ScaleFeedbackContentContext);

  const checkmarkVariantProps: CheckmarkVariantProps = {
    ...styledContext?.checkmarkVariantProps,
    ...variantProps,
    checked: context.checked,
    disabled: context.disabled,
    indeterminate: context.indeterminate,
  };

  const classes = checkmark(checkmarkVariantProps);

  const checkboxControlClassName = styledContext
    ? checkbox({
        ...styledContext.checkboxVariantProps,
        disabled: context.disabled,
      }).control
    : undefined;

  // When Lynx interpolates background-color between an opaque color and transparent black, the
  // intermediate RGB turns muddy dark. ghost transitions only the opacity of two overlays with
  // fixed unchecked and checked pressed colors (the pressed selectors live in the checkbox recipe).
  const isGhost = checkmarkVariantProps.variant === "ghost";

  return (
    <CheckmarkControlContext.Provider
      value={{ iconClassName: classes.icon, checkmarkVariantProps }}
    >
      <HeadlessCheckboxControl
        {...mergeProps(
          ref ? { ref: ref as LynxViewRef } : {},
          seedTagProps(seedTag(checkmarkSeedTagSpec, checkmarkVariantProps)),
          !hasScaledContent ? (styledContext?.scaleFeedbackTargetProps ?? {}) : {},
          nativeProps,
        )}
        className={clsx(checkboxControlClassName, classes.root, className)}
      >
        {isGhost ? <view className={classes.background} /> : null}
        {isGhost ? <view className={classes.selectedBackground} /> : null}
        {children}
      </HeadlessCheckboxControl>
    </CheckmarkControlContext.Provider>
  );
});

CheckboxControl.displayName = "CheckboxControl";

////////////////////////////////////////////////////////////////////////////////////

/**
 * Renders the icon for the current checked state. The indeterminate icon takes precedence over the
 * checked icon. Unlike React `Checkbox.Indicator`, it takes no ref.
 */
export interface CheckboxIndicatorProps extends Omit<LynxHostProps<"view">, "children"> {
  /** Icon rendered when neither checked nor indeterminate. Optional. */
  unchecked?: ReactElement<LynxIconElementProps>;
  /** Icon rendered when `checked=true` and `indeterminate=false`. */
  checked: ReactElement<LynxIconElementProps>;
  /** Icon rendered when `indeterminate=true`. */
  indeterminate?: ReactElement<LynxIconElementProps>;
}

export function CheckboxIndicator(props: CheckboxIndicatorProps) {
  const {
    unchecked,
    checked: checkedIcon,
    indeterminate: indeterminateIcon,
    className,
    ...nativeProps
  } = props;

  const context = useCheckboxContext();
  const { iconClassName, checkmarkVariantProps } = useCheckmarkControlContext("CheckboxIndicator");

  if (process.env.NODE_ENV !== "production" && context.indeterminate && !indeterminateIcon) {
    console.warn(
      "[seed-design] CheckboxIndicator: `indeterminate` prop must be provided when the checkbox is in an indeterminate state.",
    );
  }

  const icon = context.indeterminate
    ? indeterminateIcon
    : context.checked
      ? checkedIcon
      : unchecked;

  if (!icon || !isValidElement<LynxIconElementProps>(icon)) return null;

  return (
    <InternalIcon
      {...nativeProps}
      icon={icon}
      className={clsx(iconClassName, className)}
      deps={[
        context.checked,
        context.indeterminate,
        context.disabled,
        checkmarkVariantProps.tone,
        checkmarkVariantProps.variant,
        checkmarkVariantProps.size,
      ]}
    />
  );
}

CheckboxIndicator.displayName = "CheckboxIndicator";

////////////////////////////////////////////////////////////////////////////////////

export interface CheckboxLabelProps extends LynxHostProps<"text"> {}

export const CheckboxLabel = React.forwardRef<unknown, CheckboxLabelProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const context = useStyledCheckboxContext("CheckboxLabel");
  const labelAccessibilityProps = useLabelTextAccessibilityProps();

  const labelClassName = checkbox({
    ...context.checkboxVariantProps,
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

CheckboxLabel.displayName = "CheckboxLabel";

////////////////////////////////////////////////////////////////////////////////////

export interface CheckboxGroupProps extends LynxHostProps<"view"> {}

export const CheckboxGroup = React.forwardRef<unknown, CheckboxGroupProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const classes = checkboxGroup();

  return (
    <view
      {...mergeProps(
        {
          "accessibility-element": false,
          ...seedTagProps(seedTag(checkboxGroupSeedTagSpec)),
        },
        ref ? { ref: ref as LynxViewRef } : {},
        nativeProps,
      )}
      className={clsx(classes.root, className)}
    >
      {children}
    </view>
  );
});

CheckboxGroup.displayName = "CheckboxGroup";
