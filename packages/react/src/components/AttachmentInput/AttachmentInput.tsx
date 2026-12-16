"use client";

import * as React from "react";
import {
  attachmentInput,
  type AttachmentInputVariantProps,
} from "@seed-design/css/recipes/attachment-input";
import {
  FileUpload as FileUploadPrimitive,
  useFileUploadContext,
} from "@seed-design/react-file-upload";

import { useFieldContext } from "@seed-design/react-field";
import { Primitive, type PrimitiveProps } from "@seed-design/react-primitive";
import { ariaAttr, mergeProps } from "@seed-design/dom-utils";
import { inheritField } from "@seed-design/headless-core";
import { createSlotRecipeContext } from "../../utils/createSlotRecipeContext";
import { createWithStateProps } from "../../utils/createWithStateProps";
import { useFieldInputHandlers } from "../../utils/useFieldInputHandlers";

/** @internal */
export const { withProvider, withContext } = createSlotRecipeContext(attachmentInput);

const withStateProps = createWithStateProps([useFileUploadContext]);

export interface AttachmentInputRootProps
  extends AttachmentInputVariantProps, FileUploadPrimitive.RootProps {}

const FieldAwareRoot = React.forwardRef<HTMLDivElement, FileUploadPrimitive.RootProps>(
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

    return <FileUploadPrimitive.Root ref={ref} {...fieldState} {...fieldAwareProps} />;
  },
);

FieldAwareRoot.displayName = "AttachmentInputRoot";

export const AttachmentInputRoot = withProvider<HTMLDivElement, AttachmentInputRootProps>(
  FieldAwareRoot,
  "root",
);

export interface AttachmentInputContainerProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLDivElement> {}

export const AttachmentInputContainer = withContext<HTMLDivElement, AttachmentInputContainerProps>(
  withStateProps(Primitive.div),
  "container",
);

export interface AttachmentInputHiddenInputProps extends FileUploadPrimitive.HiddenInputProps {}

export const AttachmentInputHiddenInput = React.forwardRef<
  HTMLInputElement,
  AttachmentInputHiddenInputProps
>((props, ref) => {
  const fileUploadContext = useFileUploadContext();
  const fieldContext = useFieldContext({ strict: false });

  const {
    disabled: _fieldDisabled,
    readOnly: _fieldReadOnly,
    ...fieldInputProps
  } = fieldContext?.inputProps ?? {};

  const fieldAriaAttributes = fieldContext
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
      disabled: fileUploadContext.hiddenInputProps.disabled,
      readOnly: fileUploadContext.readOnly,
      invalid: fileUploadContext.invalid,
      required: fileUploadContext.required,
    },
    {
      disabled: props.disabled,
      readOnly: props.readOnly,
    },
  );

  const mergedProps = mergeProps<React.InputHTMLAttributes<HTMLInputElement>>(
    fieldAriaAttributes,
    fileUploadContext.hiddenInputProps,
    fieldInputProps,
    {
      "aria-invalid": ariaAttr(resolvedState.invalid),
      "aria-required": ariaAttr(resolvedState.required),
    },
    props,
    {
      disabled: resolvedState.disabled,
      readOnly: resolvedState.readOnly,
    },
  );

  return <FileUploadPrimitive.HiddenInput ref={ref} {...mergedProps} />;
});

AttachmentInputHiddenInput.displayName = "AttachmentInputHiddenInput";

export interface AttachmentInputItemGroupProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLUListElement> {}

export const AttachmentInputItemGroup = withContext<
  HTMLUListElement,
  AttachmentInputItemGroupProps
>(withStateProps(Primitive.ul), "itemGroup");

export interface AttachmentInputContextProps extends FileUploadPrimitive.ContextProps {}

export const AttachmentInputContext = FileUploadPrimitive.Context;
