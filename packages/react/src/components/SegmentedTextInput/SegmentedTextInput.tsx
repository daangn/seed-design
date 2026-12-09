import { composeRefs } from "@radix-ui/react-compose-refs";
import {
  segmentedTextInput,
  type SegmentedTextInputVariantProps,
} from "@seed-design/css/recipes/segmented-text-input";
import { dataAttr, mergeProps } from "@seed-design/dom-utils";
import { inheritField } from "@seed-design/headless-core";
import { useFieldContext } from "@seed-design/react-field";
import { Primitive, type PrimitiveProps } from "@seed-design/react-primitive";
import {
  SegmentedTextInput as SegmentedTextInputPrimitive,
  useSegmentedTextInputContext,
  useSegmentedTextInputSegment,
} from "@seed-design/react-segmented-text-input";
import clsx from "clsx";
import type * as React from "react";
import { Fragment, forwardRef, useState } from "react";
import { createSlotRecipeContext } from "../../utils/createSlotRecipeContext";
import { createWithStateProps } from "../../utils/createWithStateProps";

const { withProvider, withContext, useClassNames } = createSlotRecipeContext(segmentedTextInput);

const withStateProps = createWithStateProps([useSegmentedTextInputContext]);

////////////////////////////////////////////////////////////////////////////////////

export interface SegmentedTextInputRootProps
  extends SegmentedTextInputVariantProps, SegmentedTextInputPrimitive.RootProps {}

const FieldAwareRoot = forwardRef<HTMLDivElement, SegmentedTextInputPrimitive.RootProps>(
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

    return (
      <SegmentedTextInputPrimitive.Root
        ref={ref}
        // Field label names the entire group.
        aria-labelledby={fieldContext?.inputAriaAttributes["aria-labelledby"]}
        {...fieldState}
        {...otherProps}
      />
    );
  },
);

FieldAwareRoot.displayName = "SegmentedTextInputRoot";

export const SegmentedTextInputRoot = withProvider<HTMLDivElement, SegmentedTextInputRootProps>(
  FieldAwareRoot,
  "root",
);

////////////////////////////////////////////////////////////////////////////////////

interface SegmentLayoutProps {
  /**
   * When `fill`, divides the remaining space evenly.
   * @default "fit"
   */
  sizing?: "fit" | "fill";
  /**
   * Aligns the input and static text bundle inside the segment, not the text inside the input.
   * @default "start"
   */
  align?: "start" | "center";
}

export interface SegmentedTextInputInputSegmentProps
  extends SegmentLayoutProps, Omit<SegmentedTextInputPrimitive.SegmentProps, "placeholder"> {
  /**
   * Content shown in an empty segment. Non-string nodes (e.g. `<SegmentedTextInput.Dots count={1} />`)
   * are overlaid on top of the input. Not used for masked segments, which render dots for empty slots.
   */
  placeholder?: React.ReactNode;
  /**
   * Static content shown before the input. Hidden from assistive technologies.
   */
  staticPrefix?: React.ReactNode;
  /**
   * Static content shown after the input (e.g. `<SegmentedTextInput.Dots count={6} />`).
   * Hidden from assistive technologies.
   */
  staticSuffix?: React.ReactNode;
  staticText?: never;
}

export interface SegmentedTextInputStaticSegmentProps
  extends SegmentLayoutProps, PrimitiveProps, React.HTMLAttributes<HTMLSpanElement> {
  /**
   * Renders the entire segment as static content without an input. Excluded from the value array
   * and hidden from assistive technologies.
   */
  staticText: React.ReactNode;
}

export type SegmentedTextInputSegmentProps =
  | SegmentedTextInputInputSegmentProps
  | SegmentedTextInputStaticSegmentProps;

const SegmentedTextInputStaticSegment = forwardRef<
  HTMLSpanElement,
  SegmentedTextInputStaticSegmentProps
>(({ staticText, sizing = "fit", align = "start", className, ...otherProps }, ref) => {
  const classNames = useClassNames();

  return (
    <span className={classNames.segment} data-sizing={sizing} data-align={align}>
      <SegmentedTextInputPrimitive.StaticText
        ref={ref}
        {...otherProps}
        className={clsx(classNames.staticText, className)}
      >
        {staticText}
      </SegmentedTextInputPrimitive.StaticText>
    </span>
  );
});

const SegmentedTextInputInputSegment = forwardRef<
  HTMLInputElement,
  SegmentedTextInputInputSegmentProps
>(
  (
    {
      length,
      masked,
      inputMode,
      autoComplete,
      normalize,
      sizing = "fit",
      align = "start",
      placeholder,
      staticPrefix,
      staticSuffix,
      className,
      ...otherProps
    },
    ref,
  ) => {
    const classNames = useClassNames();
    const fieldContext = useFieldContext({ strict: false });
    const ctx = useSegmentedTextInputContext();
    const [focused, setFocused] = useState(false);

    const { index, value, inputRef, inputProps } = useSegmentedTextInputSegment({
      length,
      masked,
      inputMode,
      autoComplete,
      normalize,
    });

    const mergedProps = mergeProps(
      inputProps,
      fieldContext
        ? {
            "aria-describedby": fieldContext.inputAriaAttributes["aria-describedby"],
            // Clicking the Field label focuses the first input segment.
            ...(index === 0 && { id: fieldContext.inputProps.id }),
          }
        : {},
      {
        placeholder: !masked && typeof placeholder === "string" ? placeholder : undefined,
        onFocus: () => setFocused(true),
        onBlur: () => setFocused(false),
      },
      otherProps,
    );

    const disabled = ctx.disabled || !!otherProps.disabled;
    const readOnly = ctx.readOnly || !!otherProps.readOnly;

    const showPlaceholderOverlay =
      !masked && placeholder != null && typeof placeholder !== "string" && value === "";

    return (
      <span className={classNames.segment} data-sizing={sizing} data-align={align}>
        {staticPrefix && (
          <SegmentedTextInputPrimitive.StaticText
            className={classNames.staticText}
            data-position="prefix"
          >
            {staticPrefix}
          </SegmentedTextInputPrimitive.StaticText>
        )}
        <span className={classNames.valueContainer} data-sizing={sizing} data-align={align}>
          {masked ? (
            // Render dots for each slot instead of characters; place the caret after the last filled slot.
            <span
              className={classNames.dots}
              data-masked=""
              data-disabled={dataAttr(disabled)}
              aria-hidden
            >
              {Array.from({ length }, (_, i) => (
                // oxlint-disable-next-line react/no-array-index-key -- dots are identified solely by slot index.
                <Fragment key={i}>
                  {i === value.length && <MaskedCaret focused={focused} readOnly={readOnly} />}
                  <span
                    className={classNames.dot}
                    data-filled={dataAttr(i < value.length)}
                    data-disabled={dataAttr(disabled)}
                  />
                </Fragment>
              ))}
              {value.length >= length && <MaskedCaret focused={focused} readOnly={readOnly} />}
            </span>
          ) : (
            // Size the input width to match the width of `length` digit characters.
            <span className={classNames.valueSizer} aria-hidden>
              {"0".repeat(length)}
            </span>
          )}
          {showPlaceholderOverlay && (
            <span
              className={classNames.placeholder}
              data-disabled={dataAttr(disabled)}
              data-before-suffix={dataAttr(!!staticSuffix)}
              aria-hidden
            >
              {placeholder}
            </span>
          )}
          <Primitive.input
            ref={composeRefs(inputRef, ref)}
            {...mergedProps}
            className={clsx(classNames.value, className)}
          />
        </span>
        {staticSuffix && (
          <SegmentedTextInputPrimitive.StaticText
            className={classNames.staticText}
            data-position="suffix"
          >
            {staticSuffix}
          </SegmentedTextInputPrimitive.StaticText>
        )}
      </span>
    );
  },
);

function MaskedCaret({ focused, readOnly }: { focused: boolean; readOnly: boolean }) {
  const classNames = useClassNames();

  return (
    <span
      className={classNames.caret}
      data-focus={dataAttr(focused)}
      data-readonly={dataAttr(readOnly)}
    />
  );
}

export const SegmentedTextInputSegment = forwardRef<
  HTMLInputElement | HTMLSpanElement,
  SegmentedTextInputSegmentProps
>((props, ref) => {
  if (props.staticText !== undefined) {
    return (
      <SegmentedTextInputStaticSegment
        ref={ref as React.Ref<HTMLSpanElement>}
        {...(props as SegmentedTextInputStaticSegmentProps)}
      />
    );
  }

  return (
    <SegmentedTextInputInputSegment
      ref={ref as React.Ref<HTMLInputElement>}
      {...(props as SegmentedTextInputInputSegmentProps)}
    />
  );
});

SegmentedTextInputSegment.displayName = "SegmentedTextInputSegment";

////////////////////////////////////////////////////////////////////////////////////

export interface SegmentedTextInputDotsProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLSpanElement> {
  /**
   * Number of dots to render.
   */
  count: number;
}

/**
 * Renders masked slots as dots. Pass to `staticText`, `staticPrefix`, `staticSuffix`, or `placeholder`.
 * Hidden from assistive technologies.
 */
export const SegmentedTextInputDots = forwardRef<HTMLSpanElement, SegmentedTextInputDotsProps>(
  ({ count, className, ...otherProps }, ref) => {
    const classNames = useClassNames();

    return (
      <Primitive.span
        ref={ref}
        aria-hidden
        {...otherProps}
        className={clsx(classNames.dots, className)}
      >
        {Array.from({ length: count }, (_, i) => (
          // oxlint-disable-next-line react/no-array-index-key -- dots are identified solely by slot index.
          <span key={i} className={classNames.dot} />
        ))}
      </Primitive.span>
    );
  },
);

SegmentedTextInputDots.displayName = "SegmentedTextInputDots";

export interface SegmentedTextInputSeparatorProps
  extends SegmentedTextInputPrimitive.SeparatorProps {}

export const SegmentedTextInputSeparator = withContext<
  HTMLSpanElement,
  SegmentedTextInputSeparatorProps
>(SegmentedTextInputPrimitive.Separator, "separator");

export interface SegmentedTextInputSuffixProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLDivElement> {}

/**
 * Trailing element attached to the end of the input (e.g. a card issuer logo), vertically centered.
 */
export const SegmentedTextInputSuffix = withContext<HTMLDivElement, SegmentedTextInputSuffixProps>(
  withStateProps(Primitive.div),
  "suffix",
);
