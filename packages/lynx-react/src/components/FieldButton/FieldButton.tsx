import * as React from "@lynx-js/react";
import type { NodesRef } from "@lynx-js/types";
import {
  fieldButton,
  fieldButtonSeedTagSpec,
  type FieldButtonVariantProps,
} from "@seed-design/lynx-css/recipes/field-button";
import {
  FieldButtonProvider,
  useFieldButton,
  useFieldButtonButton,
  useFieldButtonClearButton,
  useFieldButtonContext,
  type UseFieldButtonContext,
  type UseFieldButtonProps,
} from "@seed-design/lynx-react-field-button";
import { useScaleFeedbackTarget } from "@seed-design/lynx-react-scale-feedback";
import { useMainThreadPress } from "@seed-design/lynx-react-use-press-tap";
import clsx from "clsx";

import { usePressFeedback } from "../../hooks/usePressFeedback";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";
import { toArray } from "../../utils/children";
import type { LynxHostProps, LynxPressableProps, LynxTextRef, LynxViewRef } from "../../types";
import { InternalIcon, type InternalIconProps } from "../Icon/Icon";

interface StyledFieldButtonContextValue extends UseFieldButtonContext {
  variantProps: FieldButtonVariantProps;
  /** Drives the Root's Content Scale from the Button's press decision. */
  mainThreadOnPressedChange: (pressed: boolean) => void;
}

function isStyledFieldButtonContext(
  context: UseFieldButtonContext,
): context is StyledFieldButtonContextValue {
  return "variantProps" in context;
}

function useStyledFieldButtonContext(consumer: string): StyledFieldButtonContextValue {
  const context = useFieldButtonContext();

  if (!isStyledFieldButtonContext(context)) {
    throw new Error(`<${consumer}/> must be rendered inside a styled <FieldButton.Root/>.`);
  }

  return context;
}

////////////////////////////////////////////////////////////////////////////////////

/**
 * @platform Lynx
 *
 * Assembles the SEED recipe, stroke, Content Scale, and Value/Placeholder/affix presentation on top of
 * the state, press, and accessibility of `@seed-design/lynx-react-field-button`.
 *
 * Unsupported compared to web:
 * - `size="responsive"`: Lynx has no CSS viewport breakpoints
 * - HTML form submission such as `name` and HiddenInput, and DOM ARIA id references
 * - Content Scale applies only when Button is a direct child of Root or inside a Fragment.
 *   A Button wrapped in a custom component keeps its structure and skips Content Scale.
 */
export interface FieldButtonRootProps
  extends
    Omit<FieldButtonVariantProps, "pressed">,
    Pick<UseFieldButtonProps, "values" | "onValuesChange">,
    Omit<LynxHostProps<"view">, keyof FieldButtonVariantProps | keyof UseFieldButtonProps> {}

export const FieldButtonRoot = React.forwardRef<NodesRef, FieldButtonRootProps>(
  (props, forwardedRef) => {
    const [variantProps, otherProps] = fieldButton.splitVariantProps(props);
    const { children, className, values, onValuesChange, ...nativeProps } = otherProps;

    const api = useFieldButton({
      values,
      onValuesChange,
      disabled: variantProps.disabled,
      invalid: variantProps.invalid,
      readOnly: variantProps.readOnly,
    });

    const classes = fieldButton(variantProps);

    const { scaleFeedbackTargetProps, mainThreadOnPressedChange } = useScaleFeedbackTarget({
      disabled: !api.interactive,
    });

    const childArray = flattenFieldButtonChildren(children);
    const buttonChildren = childArray.filter(isFieldButtonButton);
    const contentChildren = childArray.filter((child) => !isFieldButtonButton(child));

    const contextValue = React.useMemo<StyledFieldButtonContextValue>(
      () => ({ ...api, variantProps, mainThreadOnPressedChange }),
      [api, variantProps, mainThreadOnPressedChange],
    );

    return (
      <FieldButtonProvider value={contextValue}>
        <view
          {...(forwardedRef ? { ref: forwardedRef } : {})}
          className={clsx(classes.root, className)}
          {...mergeProps(seedTagProps(seedTag(fieldButtonSeedTagSpec, variantProps)), nativeProps)}
        >
          {buttonChildren.length > 0 ? (
            <>
              {buttonChildren}
              <view {...scaleFeedbackTargetProps} className={classes.content}>
                {contentChildren}
              </view>
            </>
          ) : (
            children
          )}
        </view>
      </FieldButtonProvider>
    );
  },
);

FieldButtonRoot.displayName = "FieldButtonRoot";

////////////////////////////////////////////////////////////////////////////////////

export interface FieldButtonButtonProps
  extends Omit<LynxHostProps<"view">, keyof LynxPressableProps>, LynxPressableProps {}

export const FieldButtonButton = React.forwardRef<unknown, FieldButtonButtonProps>((props, ref) => {
  const context = useStyledFieldButtonContext("FieldButton.Button");

  const {
    children,
    className,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "accessibility-element": accessibilityElement,
    "accessibility-traits": accessibilityTraits,
    ...nativeProps
  } = props;

  // The Main Thread press decision owns the press; the headless touch handlers would track an
  // undelayed one.
  const [pressed, setPressed] = React.useState(false);

  const pressTriggerProps = useMainThreadPress({
    disabled: !context.interactive,
    onPressedChange: setPressed,
    mainThreadOnPressedChange: context.mainThreadOnPressedChange,
  });

  const {
    buttonProps: {
      bindtouchstart: _bindtouchstart,
      bindtouchend: _bindtouchend,
      bindtouchcancel: _bindtouchcancel,
      ...buttonProps
    },
  } = useFieldButtonButton({
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "accessibility-element": accessibilityElement,
    "accessibility-traits": accessibilityTraits,
  });

  const classes = fieldButton({
    ...context.variantProps,
    pressed: pressed && context.interactive,
  });

  return (
    <view
      {...(ref ? { ref: ref as LynxViewRef } : {})}
      className={clsx(classes.button, className)}
      {...mergeProps(pressTriggerProps, buttonProps, nativeProps)}
    >
      <view className={classes.baseStroke} accessibility-elements-hidden={true} />
      <view className={classes.stroke} accessibility-elements-hidden={true} />
      {children}
    </view>
  );
});

FieldButtonButton.displayName = "FieldButtonButton";

function isFieldButtonButton(node: React.ReactNode) {
  return React.isValidElement(node) && node.type === FieldButtonButton;
}

function flattenFieldButtonChildren(children: React.ReactNode): React.ReactNode[] {
  return toArray(children).flatMap((child) =>
    React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment
      ? flattenFieldButtonChildren(child.props.children)
      : [child],
  );
}

////////////////////////////////////////////////////////////////////////////////////

export interface FieldButtonValueProps extends LynxHostProps<"text"> {}

export const FieldButtonValue = React.forwardRef<unknown, FieldButtonValueProps>((props, ref) => {
  const context = useStyledFieldButtonContext("FieldButton.Value");
  const classes = fieldButton(context.variantProps);
  const { children, className, ...nativeProps } = props;

  return (
    <text
      {...(ref ? { ref: ref as LynxTextRef } : {})}
      className={clsx(classes.value, className)}
      accessibility-elements-hidden={true}
      {...nativeProps}
    >
      {children}
    </text>
  );
});

FieldButtonValue.displayName = "FieldButtonValue";

export interface FieldButtonPlaceholderProps extends LynxHostProps<"text"> {}

export const FieldButtonPlaceholder = React.forwardRef<unknown, FieldButtonPlaceholderProps>(
  (props, ref) => {
    const context = useStyledFieldButtonContext("FieldButton.Placeholder");
    const classes = fieldButton(context.variantProps);
    const { children, className, ...nativeProps } = props;

    return (
      <text
        {...(ref ? { ref: ref as LynxTextRef } : {})}
        className={clsx(classes.placeholder, className)}
        accessibility-elements-hidden={true}
        {...nativeProps}
      >
        {children}
      </text>
    );
  },
);

FieldButtonPlaceholder.displayName = "FieldButtonPlaceholder";

////////////////////////////////////////////////////////////////////////////////////

export interface FieldButtonPrefixTextProps extends LynxHostProps<"text"> {}

export const FieldButtonPrefixText = React.forwardRef<unknown, FieldButtonPrefixTextProps>(
  (props, ref) => {
    const context = useStyledFieldButtonContext("FieldButton.PrefixText");
    const classes = fieldButton(context.variantProps);
    const { children, className, ...nativeProps } = props;

    return (
      <text
        {...(ref ? { ref: ref as LynxTextRef } : {})}
        className={clsx(classes.prefixText, className)}
        accessibility-elements-hidden={true}
        {...nativeProps}
      >
        {children}
      </text>
    );
  },
);

FieldButtonPrefixText.displayName = "FieldButtonPrefixText";

export interface FieldButtonPrefixIconProps extends InternalIconProps {}

export const FieldButtonPrefixIcon = React.forwardRef<unknown, FieldButtonPrefixIconProps>(
  (props, ref) => {
    const context = useStyledFieldButtonContext("FieldButton.PrefixIcon");
    const classes = fieldButton(context.variantProps);
    const { className, ...otherProps } = props;

    return (
      <InternalIcon
        ref={ref}
        className={clsx(classes.prefixIcon, className)}
        accessibility-elements-hidden={true}
        {...otherProps}
      />
    );
  },
);

FieldButtonPrefixIcon.displayName = "FieldButtonPrefixIcon";

export interface FieldButtonSuffixTextProps extends LynxHostProps<"text"> {}

export const FieldButtonSuffixText = React.forwardRef<unknown, FieldButtonSuffixTextProps>(
  (props, ref) => {
    const context = useStyledFieldButtonContext("FieldButton.SuffixText");
    const classes = fieldButton(context.variantProps);
    const { children, className, ...nativeProps } = props;

    return (
      <text
        {...(ref ? { ref: ref as LynxTextRef } : {})}
        className={clsx(classes.suffixText, className)}
        accessibility-elements-hidden={true}
        {...nativeProps}
      >
        {children}
      </text>
    );
  },
);

FieldButtonSuffixText.displayName = "FieldButtonSuffixText";

export interface FieldButtonSuffixIconProps extends InternalIconProps {}

export const FieldButtonSuffixIcon = React.forwardRef<unknown, FieldButtonSuffixIconProps>(
  (props, ref) => {
    const context = useStyledFieldButtonContext("FieldButton.SuffixIcon");
    const classes = fieldButton(context.variantProps);
    const { className, ...otherProps } = props;

    return (
      <InternalIcon
        ref={ref}
        className={clsx(classes.suffixIcon, className)}
        accessibility-elements-hidden={true}
        {...otherProps}
      />
    );
  },
);

FieldButtonSuffixIcon.displayName = "FieldButtonSuffixIcon";

////////////////////////////////////////////////////////////////////////////////////

export interface FieldButtonClearButtonProps extends InternalIconProps, LynxPressableProps {}

export const FieldButtonClearButton = React.forwardRef<unknown, FieldButtonClearButtonProps>(
  (props, ref) => {
    const context = useStyledFieldButtonContext("FieldButton.ClearButton");

    const {
      className,
      bindtap,
      "main-thread:bindtap": mainThreadBindtap,
      "accessibility-element": accessibilityElement,
      "accessibility-label": accessibilityLabel,
      "accessibility-traits": accessibilityTraits,
      ...otherProps
    } = props;

    const { pressed, pressTriggerProps, scaleFeedbackTargetProps } = usePressFeedback({
      disabled: !context.interactive,
    });

    // usePressFeedback owns the press; the headless touch handlers would track an undelayed one.
    const {
      rendered,
      clearButtonProps: {
        bindtouchstart: _bindtouchstart,
        bindtouchend: _bindtouchend,
        bindtouchcancel: _bindtouchcancel,
        ...clearButtonProps
      },
    } = useFieldButtonClearButton({
      bindtap,
      "main-thread:bindtap": mainThreadBindtap,
      "accessibility-element": accessibilityElement,
      "accessibility-traits": accessibilityTraits,
    });

    const classes = fieldButton({ ...context.variantProps, pressed });

    if (!rendered) return null;

    if (process.env.NODE_ENV !== "production" && !accessibilityLabel) {
      console.warn("FieldButton.ClearButton requires `accessibility-label` for accessibility.");
    }

    return (
      <InternalIcon
        ref={ref}
        className={clsx(classes.clearButton, className)}
        accessibility-label={accessibilityLabel}
        {...mergeProps(
          { flatten: false },
          clearButtonProps,
          pressTriggerProps,
          scaleFeedbackTargetProps,
          otherProps,
        )}
      />
    );
  },
);

FieldButtonClearButton.displayName = "FieldButtonClearButton";
