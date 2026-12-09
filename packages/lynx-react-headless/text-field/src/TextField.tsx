import * as React from "@lynx-js/react";
import type { IntrinsicElements, NodesRef } from "@lynx-js/types";
import { useTextField, type UseTextFieldProps } from "./useTextField.js";
import { TextFieldProvider } from "./useTextFieldContext.js";
import { useTextFieldInput, type UseTextFieldInputProps } from "./useTextFieldInput.js";

type ViewProps = IntrinsicElements["view"];
type NativeInputProps = IntrinsicElements["input"];
type NativeTextareaProps = IntrinsicElements["textarea"];

export interface TextFieldRootProps
  extends UseTextFieldProps, Omit<ViewProps, keyof UseTextFieldProps> {}

/**
 * Unstyled native `<view>` that provides TextField state to child input parts.
 * The forwarded ref and `useTextFieldContext().rootRef` point to the same node.
 * Tapping anywhere focuses the input part, and `ignore-focus` is enabled by default so other inputs are not blurred.
 */
export const TextFieldRoot = React.forwardRef<NodesRef, TextFieldRootProps>(
  (props, forwardedRef) => {
    const {
      children,
      value,
      defaultValue,
      onValueChange,
      required,
      disabled,
      readOnly,
      invalid,
      name,
      nativeInsertionMaxLength,
      bindtap,
      "ignore-focus": ignoreFocus,
      ...nativeProps
    } = props;

    const api = useTextField({
      value,
      defaultValue,
      onValueChange,
      required,
      disabled,
      readOnly,
      invalid,
      name,
      nativeInsertionMaxLength,
    });

    const { rootRef, rootProps } = api;

    const handleTap = React.useCallback<NonNullable<ViewProps["bindtap"]>>(
      (event) => {
        "background only";

        bindtap?.(event);
        rootProps.bindtap(event);
      },
      [bindtap, rootProps],
    );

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
      <TextFieldProvider value={api}>
        <view
          ref={ref as ViewProps["ref"]}
          {...nativeProps}
          ignore-focus={ignoreFocus ?? rootProps["ignore-focus"]}
          bindtap={handleTap}
        >
          {children}
        </view>
      </TextFieldProvider>
    );
  },
);

TextFieldRoot.displayName = "TextFieldRoot";

export interface TextFieldInputProps
  extends UseTextFieldInputProps, Omit<NativeInputProps, keyof UseTextFieldInputProps | "ref"> {}

/**
 * Unstyled native `<input>`. Must be rendered inside `TextFieldRoot`.
 * When `readOnly`, renders the value (or `placeholder` when empty) as `<text>` to avoid native focus, selection,
 * and edit menus; masks with `•` when `type="password"`. In that mode, the ref points to `<text>`.
 */
export const TextFieldInput = React.forwardRef<NodesRef, TextFieldInputProps>((props, ref) => {
  const api = useTextFieldInput(props, ref);

  if (api.readOnly) {
    const text =
      api.value === ""
        ? props.placeholder
        : props.type === "password"
          ? Array.from(api.value, () => "•").join("")
          : api.value;

    return <text {...(api.readOnlyTextProps as IntrinsicElements["text"])}>{text}</text>;
  }

  return <input {...(api.inputProps as NativeInputProps)} />;
});

TextFieldInput.displayName = "TextFieldInput";

export interface TextFieldTextareaProps
  extends UseTextFieldInputProps, Omit<NativeTextareaProps, keyof UseTextFieldInputProps | "ref"> {}

/**
 * Unstyled native `<textarea>`. Must be rendered inside `TextFieldRoot`.
 * Notifies KeyboardAvoidingScrollView on resize so growing content stays above the keyboard.
 * When `readOnly`, renders the value (or `placeholder` when empty) as `<text>`, and the ref points to `<text>`.
 */
export const TextFieldTextarea = React.forwardRef<NodesRef, TextFieldTextareaProps>(
  (props, ref) => {
    const api = useTextFieldInput(props, ref);
    const { notifyLayoutChanged } = api;
    const { bindlayoutchange } = props;

    const handleLayoutChange = React.useCallback<
      NonNullable<NativeTextareaProps["bindlayoutchange"]>
    >(
      (event) => {
        "background only";

        notifyLayoutChanged();
        bindlayoutchange?.(event);
      },
      [bindlayoutchange, notifyLayoutChanged],
    );

    if (api.readOnly) {
      return (
        <text {...(api.readOnlyTextProps as IntrinsicElements["text"])}>
          {api.value === "" ? props.placeholder : api.value}
        </text>
      );
    }

    return (
      <textarea
        {...(api.inputProps as NativeTextareaProps)}
        bindlayoutchange={handleLayoutChange}
      />
    );
  },
);

TextFieldTextarea.displayName = "TextFieldTextarea";
