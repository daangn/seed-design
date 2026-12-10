import * as React from "@lynx-js/react";
import type { NodesRef } from "@lynx-js/types";
import { field, fieldSeedTagSpec } from "@seed-design/lynx-css/recipes/field";
import {
  fieldLabel,
  fieldLabelSeedTagSpec,
  type FieldLabelVariantProps,
} from "@seed-design/lynx-css/recipes/field-label";
import {
  FieldDescription as HeadlessFieldDescription,
  FieldErrorMessage as HeadlessFieldErrorMessage,
  FieldLabel as HeadlessFieldLabel,
  FieldRoot as HeadlessFieldRoot,
  useFieldContext,
  type UseFieldProps,
} from "@seed-design/lynx-react-field";
import clsx from "clsx";

import type { LynxHostProps, LynxTextRef, LynxViewRef } from "../../types";
import { createSlotRecipeContext } from "../../utils/create-slot-recipe-context";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";

const { ClassNamesProvider: FieldClassNamesProvider, useClassNames: useFieldClassNames } =
  createSlotRecipeContext(field);

const { ClassNamesProvider: FieldLabelClassNamesProvider, useClassNames: useFieldLabelClassNames } =
  createSlotRecipeContext(fieldLabel);

////////////////////////////////////////////////////////////////////////////////////

/**
 * @platform Lynx
 *
 * Composes SEED recipes and the helper-text slots on top of the state and native root of
 * `@seed-design/lynx-react-field`.
 *
 * Not supported compared to the web:
 * - HTML label `for` linking and the native form `name` submission model
 * - DOM ARIA id linking. Set `accessibility-label` on the input component instead.
 */
export interface FieldRootProps
  extends UseFieldProps, Omit<LynxHostProps<"view">, keyof UseFieldProps> {}

export const FieldRoot = React.forwardRef<NodesRef, FieldRootProps>((props, ref) => {
  const { children, className, invalid = false, ...otherProps } = props;
  const classes = field({ invalid });

  return (
    <HeadlessFieldRoot
      ref={ref}
      invalid={invalid}
      {...mergeProps(seedTagProps(seedTag(fieldSeedTagSpec)), otherProps)}
      className={clsx(classes.root, className)}
    >
      <FieldClassNamesProvider value={classes}>{children}</FieldClassNamesProvider>
    </HeadlessFieldRoot>
  );
});

FieldRoot.displayName = "FieldRoot";

////////////////////////////////////////////////////////////////////////////////////

export interface FieldHeaderProps extends LynxHostProps<"view"> {}

export const FieldHeader = React.forwardRef<unknown, FieldHeaderProps>((props, ref) => {
  const classes = useFieldClassNames();
  const { children, className, ...nativeProps } = props;

  return (
    <view
      {...mergeProps(ref ? { ref: ref as LynxViewRef } : {}, nativeProps)}
      className={clsx(classes.header, className)}
    >
      {children}
    </view>
  );
});

FieldHeader.displayName = "FieldHeader";

export interface FieldLabelProps
  extends FieldLabelVariantProps, Omit<LynxHostProps<"text">, keyof FieldLabelVariantProps> {}

export const FieldLabel = React.forwardRef<unknown, FieldLabelProps>((props, ref) => {
  const [variantProps, otherProps] = fieldLabel.splitVariantProps(props);
  const { children, className, ...nativeProps } = otherProps;
  const classes = fieldLabel(variantProps);

  return (
    <FieldLabelClassNamesProvider value={classes}>
      <HeadlessFieldLabel
        ref={ref}
        {...mergeProps(seedTagProps(seedTag(fieldLabelSeedTagSpec, variantProps)), nativeProps)}
        className={clsx(classes.root, className)}
      >
        {children}
      </HeadlessFieldLabel>
    </FieldLabelClassNamesProvider>
  );
});

FieldLabel.displayName = "FieldLabel";

export interface FieldIndicatorTextProps extends LynxHostProps<"text"> {}

export const FieldIndicatorText = React.forwardRef<unknown, FieldIndicatorTextProps>(
  (props, ref) => {
    const classes = useFieldLabelClassNames();
    const { children, className, ...nativeProps } = props;

    return (
      <text
        {...mergeProps(ref ? { ref: ref as LynxTextRef } : {}, nativeProps)}
        className={clsx(classes.indicatorText, className)}
      >
        {"\u00a0"}
        {children}
      </text>
    );
  },
);

FieldIndicatorText.displayName = "FieldIndicatorText";

export interface FieldRequiredIndicatorProps extends LynxHostProps<"text"> {}

export const FieldRequiredIndicator = React.forwardRef<unknown, FieldRequiredIndicatorProps>(
  (props, ref) => {
    const classes = useFieldLabelClassNames();
    const { children = "*", className, ...nativeProps } = props;

    return (
      <text
        {...mergeProps(
          { "accessibility-elements-hidden": true },
          nativeProps,
          ref ? { ref: ref as LynxTextRef } : {},
        )}
        className={clsx(classes.indicatorIcon, className)}
      >
        {"\u200a"}
        {children}
      </text>
    );
  },
);

FieldRequiredIndicator.displayName = "FieldRequiredIndicator";

////////////////////////////////////////////////////////////////////////////////////

export interface FieldFooterProps extends LynxHostProps<"view"> {}

export const FieldFooter = React.forwardRef<unknown, FieldFooterProps>((props, ref) => {
  const classes = useFieldClassNames();
  const { children, className, ...nativeProps } = props;

  return (
    <view
      {...mergeProps(ref ? { ref: ref as LynxViewRef } : {}, nativeProps)}
      className={clsx(classes.footer, className)}
    >
      {children}
    </view>
  );
});

FieldFooter.displayName = "FieldFooter";

export interface FieldDescriptionProps extends LynxHostProps<"text"> {}

export const FieldDescription = React.forwardRef<unknown, FieldDescriptionProps>((props, ref) => {
  const classes = useFieldClassNames();
  const { children, className, ...nativeProps } = props;

  return (
    <HeadlessFieldDescription
      ref={ref}
      {...nativeProps}
      className={clsx(classes.description, className)}
    >
      {children}
    </HeadlessFieldDescription>
  );
});

FieldDescription.displayName = "FieldDescription";

export interface FieldErrorMessageProps extends LynxHostProps<"text"> {}

export const FieldErrorMessage = React.forwardRef<unknown, FieldErrorMessageProps>((props, ref) => {
  const classes = useFieldClassNames();
  const { children, className, ...nativeProps } = props;

  return (
    <HeadlessFieldErrorMessage
      ref={ref}
      {...nativeProps}
      className={clsx(classes.errorMessage, className)}
    >
      {children}
    </HeadlessFieldErrorMessage>
  );
});

FieldErrorMessage.displayName = "FieldErrorMessage";

////////////////////////////////////////////////////////////////////////////////////

export interface FieldCharacterCountProps extends Omit<LynxHostProps<"view">, "children"> {
  /** Current number of characters or graphemes */
  current: number;
  /** Maximum number of characters or graphemes allowed */
  max: number;
}

export const FieldCharacterCount = React.forwardRef<unknown, FieldCharacterCountProps>(
  (props, ref) => {
    const { current, max, className, ...nativeProps } = props;
    const context = useFieldContext();
    const classes = field({ invalid: context.invalid, empty: current === 0 });

    return (
      <view
        {...mergeProps(ref ? { ref: ref as LynxViewRef } : {}, nativeProps)}
        className={clsx(classes.characterCountArea, className)}
      >
        {/* Passing the number 0 as-is makes the Preact text diff read the previous value as `{}`, sending a patch on every rerender. */}
        <text className={classes.characterCount}>{String(current)}</text>
        <text className={classes.maxCharacterCount}>/{max}</text>
      </view>
    );
  },
);

FieldCharacterCount.displayName = "FieldCharacterCount";
