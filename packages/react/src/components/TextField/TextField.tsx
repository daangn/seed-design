import { useLayoutEffect } from "@radix-ui/react-use-layout-effect";
import { Primitive, type PrimitiveProps } from "@seed-design/react-primitive";
import { TextField, useTextFieldContext } from "@seed-design/react-text-field";
import { useFieldContext } from "@seed-design/react-field";
import { textInput, type TextInputVariantProps } from "@seed-design/css/recipes/text-input";
import clsx from "clsx";
import type * as React from "react";
import { forwardRef, useCallback, useRef } from "react";
import { createSlotRecipeContext } from "../../utils/createSlotRecipeContext";
import { createWithStateProps } from "../../utils/createWithStateProps";
import { InternalIcon, type InternalIconProps } from "../private/Icon";
import { composeRefs } from "@radix-ui/react-compose-refs";
import { mergeProps } from "@seed-design/dom-utils";
import { inheritField } from "@seed-design/headless-core";
import { useFieldInputHandlers } from "../../utils/useFieldInputHandlers";

const { withProvider, withContext, useClassNames } = createSlotRecipeContext(textInput);

const withStateProps = createWithStateProps([useTextFieldContext]);

////////////////////////////////////////////////////////////////////////////////////

export interface TextFieldRootProps extends TextInputVariantProps, TextField.RootProps {}

const FieldAwareRoot = forwardRef<HTMLDivElement, TextField.RootProps>(
  ({ disabled, readOnly, invalid, required, ...otherProps }, ref) => {
    const fieldContext = useFieldContext({ strict: false });

    const fieldState = inheritField(
      fieldContext
        ? {
            disabled: fieldContext.inputProps.disabled,
            readOnly: fieldContext.inputProps.readOnly,
            invalid: fieldContext.invalid,
            required: fieldContext.required,
          }
        : null,
      { disabled, readOnly, invalid, required },
    );

    const fieldAwareProps = useFieldInputHandlers(otherProps);

    return <TextField.Root ref={ref} {...fieldState} {...fieldAwareProps} />;
  },
);

FieldAwareRoot.displayName = "TextFieldRoot";

export const TextFieldRoot = withProvider<HTMLDivElement, TextFieldRootProps>(
  FieldAwareRoot,
  "root",
);

////////////////////////////////////////////////////////////////////////////////////

export interface TextFieldPrefixIconProps extends InternalIconProps {}

export const TextFieldPrefixIcon = withContext<SVGSVGElement, TextFieldPrefixIconProps>(
  withStateProps(InternalIcon),
  "prefixIcon",
);

export interface TextFieldPrefixTextProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLSpanElement> {}

export const TextFieldPrefixText = withContext<HTMLSpanElement, TextFieldPrefixTextProps>(
  withStateProps(Primitive.span),
  "prefixText",
);

export interface TextFieldSuffixIconProps extends InternalIconProps {}

export const TextFieldSuffixIcon = withContext<SVGSVGElement, TextFieldSuffixIconProps>(
  withStateProps(InternalIcon),
  "suffixIcon",
);

export interface TextFieldSuffixTextProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLSpanElement> {}

export const TextFieldSuffixText = withContext<HTMLSpanElement, TextFieldSuffixTextProps>(
  withStateProps(Primitive.span),
  "suffixText",
);

////////////////////////////////////////////////////////////////////////////////////

export interface TextFieldInputProps extends TextField.InputProps {}

export const TextFieldInput = forwardRef<HTMLInputElement, TextFieldInputProps>(
  ({ className, ...otherProps }, ref) => {
    const classNames = useClassNames();
    const textFieldContext = useTextFieldContext();
    const fieldContext = useFieldContext({ strict: false });

    const {
      disabled: _fieldDisabled,
      readOnly: _fieldReadOnly,
      ...fieldInputProps
    } = fieldContext?.inputProps ?? {};

    const fieldAriaAttributes: React.InputHTMLAttributes<HTMLInputElement> = fieldContext
      ? {
          ...(fieldContext.inputAriaAttributes["aria-labelledby"] && {
            "aria-labelledby": fieldContext.inputAriaAttributes["aria-labelledby"],
          }),
          ...(fieldContext.inputAriaAttributes["aria-describedby"] && {
            "aria-describedby": fieldContext.inputAriaAttributes["aria-describedby"],
          }),
        }
      : {};

    const resolvedState = inheritField(
      {
        disabled: textFieldContext.inputProps.disabled,
        readOnly: textFieldContext.inputProps.readOnly,
        invalid: textFieldContext.invalid,
        required: textFieldContext.required,
      },
      {
        disabled: otherProps.disabled,
        readOnly: otherProps.readOnly,
      },
    );

    const mergedProps = mergeProps(
      fieldAriaAttributes,
      textFieldContext.inputProps,
      fieldInputProps,
      otherProps,
      {
        disabled: resolvedState.disabled,
        readOnly: resolvedState.readOnly,
      },
    );

    if (
      // if not in field, then must have aria-label or aria-labelledby
      !fieldContext &&
      !otherProps["aria-label"] &&
      !otherProps["aria-labelledby"]
    ) {
      console.warn(
        "TextFieldInput: Please provide `aria-label` or `aria-labelledby` for accessibility, or put `TextFieldInput` inside a `Field` where a `FieldLabel` is provided.",
      );
    }

    return (
      <TextField.Input ref={ref} {...mergedProps} className={clsx(classNames.value, className)} />
    );
  },
);

TextFieldInput.displayName = "TextFieldInput";

export interface TextFieldTextareaProps extends TextField.TextareaProps {
  /**
   * `true`이면 textarea의 높이가 내용에 맞춰 자동으로 조절됩니다.
   * @default true
   */
  autoresize?: boolean;
}

export const TextFieldTextarea = forwardRef<HTMLTextAreaElement, TextFieldTextareaProps>(
  ({ className, autoresize = true, ...otherProps }, ref) => {
    const classNames = useClassNames();
    const textFieldContext = useTextFieldContext();
    const fieldContext = useFieldContext({ strict: false });

    const {
      disabled: _fieldDisabled,
      readOnly: _fieldReadOnly,
      ...fieldInputProps
    } = fieldContext?.inputProps ?? {};

    const fieldAriaAttributes: React.TextareaHTMLAttributes<HTMLTextAreaElement> = fieldContext
      ? {
          ...(fieldContext.inputAriaAttributes["aria-labelledby"] && {
            "aria-labelledby": fieldContext.inputAriaAttributes["aria-labelledby"],
          }),
          ...(fieldContext.inputAriaAttributes["aria-describedby"] && {
            "aria-describedby": fieldContext.inputAriaAttributes["aria-describedby"],
          }),
        }
      : {};

    const resolvedState = inheritField(
      {
        disabled: textFieldContext.inputProps.disabled,
        readOnly: textFieldContext.inputProps.readOnly,
        invalid: textFieldContext.invalid,
        required: textFieldContext.required,
      },
      {
        disabled: otherProps.disabled,
        readOnly: otherProps.readOnly,
      },
    );

    const mergedProps = mergeProps(
      fieldAriaAttributes,
      textFieldContext.inputProps,
      fieldInputProps,
      otherProps,
      {
        disabled: resolvedState.disabled,
        readOnly: resolvedState.readOnly,
      },
    );

    if (
      // if not in field, then must have aria-label or aria-labelledby
      !fieldContext &&
      !otherProps["aria-label"] &&
      !otherProps["aria-labelledby"]
    ) {
      console.warn(
        "TextFieldTextarea: Please provide `aria-label` or `aria-labelledby` for accessibility, or put `TextFieldTextarea` inside a `Field` where a `FieldLabel` is provided.",
      );
    }

    // referenced from React Spectrum
    const inputRef = useRef<HTMLTextAreaElement>(null);

    // oxlint-disable-next-line react/exhaustive-deps -- intended
    const onHeightChange = useCallback(() => {
      if (!inputRef.current) return;
      if (otherProps.style?.height) return;
      if (!autoresize) return;

      // Quiet textareas always grow based on their text content.
      // Standard textareas also grow by default, unless an explicit height is set.

      const input = inputRef.current;
      const prevAlignment = input.style.alignSelf;
      const prevOverflow = input.style.overflow;
      // Firefox scroll position is lost when overflow: 'hidden' is applied so we skip applying it.
      // The measure/applied height is also incorrect/reset if we turn on and off
      // overflow: hidden in Firefox https://bugzilla.mozilla.org/show_bug.cgi?id=1787062
      const isFirefox = "MozAppearance" in input.style;

      if (!isFirefox) {
        input.style.overflow = "hidden";
      }

      // Reading scrollHeight while height is "auto" commits the shrunk layout. If the remaining
      // scroll distance below is smaller than the shrinkage, ancestor scrollTop (including the
      // document) is clamped and not restored when height grows back. Lock the parent height
      // while measuring so outer layout does not shrink.
      const parent = input.parentElement;
      const prevParentMinHeight = parent?.style.minHeight ?? "";
      if (parent) parent.style.minHeight = getComputedStyle(parent).height;

      input.style.alignSelf = "start";
      input.style.height = "auto";

      // offsetHeight - clientHeight accounts for the border/padding.
      input.style.height = `${input.scrollHeight + (input.offsetHeight - input.clientHeight)}px`;

      input.style.overflow = prevOverflow;
      input.style.alignSelf = prevAlignment;
      if (parent) parent.style.minHeight = prevParentMinHeight;
    }, [inputRef, otherProps.style?.height, autoresize]);

    useLayoutEffect(() => {
      if (inputRef.current) {
        onHeightChange();
      }
    }, [onHeightChange, textFieldContext.value, inputRef]);

    return (
      <TextField.Textarea
        ref={composeRefs(inputRef, ref)}
        {...mergedProps}
        className={clsx(classNames.value, className)}
      />
    );
  },
);

TextFieldTextarea.displayName = "TextFieldTextarea";
