import * as React from "@lynx-js/react";
import type { IntrinsicElements, NodesRef } from "@lynx-js/types";
import { useField, type UseFieldProps } from "./useField.js";
import { FieldProvider, useFieldContext } from "./useFieldContext.js";

type ViewProps = IntrinsicElements["view"];
type TextProps = IntrinsicElements["text"];

export interface FieldRootProps extends UseFieldProps, Omit<ViewProps, keyof UseFieldProps> {}

/**
 * Unstyled native `<view>` that provides Field state to its descendants.
 * The forwarded ref and `useFieldContext().rootRef` point to the same node.
 */
export const FieldRoot = React.forwardRef<NodesRef, FieldRootProps>((props, forwardedRef) => {
  const { children, required, disabled, readOnly, invalid, ...nativeProps } = props;
  const api = useField({ required, disabled, readOnly, invalid });
  const { rootRef } = api;

  const ref = React.useMemo<React.Ref<NodesRef>>(() => {
    if (!forwardedRef) return rootRef;

    return (node: NodesRef | null) => {
      "background only";
      rootRef.current = node;

      if (typeof forwardedRef === "function") forwardedRef(node);
      else forwardedRef.current = node;
    };
  }, [forwardedRef, rootRef]);

  return (
    <FieldProvider value={api}>
      <view ref={ref as ViewProps["ref"]} {...nativeProps}>
        {children}
      </view>
    </FieldProvider>
  );
});

FieldRoot.displayName = "FieldRoot";

export interface FieldLabelProps extends TextProps {}

/**
 * Unstyled native `<text>` that shows the Field name. Render it only inside `FieldRoot`.
 * Lynx has no id linking between a label and an input, so set `accessibility-label` on the input separately.
 */
export const FieldLabel = React.forwardRef<unknown, FieldLabelProps>((props, ref) => {
  const { children, ...nativeProps } = props;
  useFieldContext();

  return (
    <text {...(ref ? { ref: ref as TextProps["ref"] } : {})} {...nativeProps}>
      {children}
    </text>
  );
});

FieldLabel.displayName = "FieldLabel";

export interface FieldDescriptionProps extends TextProps {}

/**
 * Unstyled native `<text>` that shows a helper description. Render it only inside `FieldRoot`.
 */
export const FieldDescription = React.forwardRef<unknown, FieldDescriptionProps>((props, ref) => {
  const { children, ...nativeProps } = props;
  useFieldContext();

  return (
    <text {...(ref ? { ref: ref as TextProps["ref"] } : {})} {...nativeProps}>
      {children}
    </text>
  );
});

FieldDescription.displayName = "FieldDescription";

export interface FieldErrorMessageProps extends TextProps {}

/**
 * Unstyled native `<text>` that shows an error message. Render it only inside `FieldRoot`.
 * The consumer decides whether to show it, e.g. from `invalid`.
 */
export const FieldErrorMessage = React.forwardRef<unknown, FieldErrorMessageProps>((props, ref) => {
  const { children, ...nativeProps } = props;
  useFieldContext();

  return (
    <text {...(ref ? { ref: ref as TextProps["ref"] } : {})} {...nativeProps}>
      {children}
    </text>
  );
});

FieldErrorMessage.displayName = "FieldErrorMessage";
