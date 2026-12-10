"use client";

import { IconExclamationmarkCircleFill } from "@karrotmarket/react-monochrome-icon";
import {
  RadioGroup as SeedRadioGroup,
  RadioGroupField as SeedRadioGroupField,
  PrefixIcon,
  VisuallyHidden,
  resolveFieldSlots,
} from "@seed-design/react";
import { radioGroup, type RadioGroupVariantProps } from "@seed-design/css/recipes/radio-group";
import * as React from "react";

export interface RadioGroupProps
  extends Omit<SeedRadioGroupField.RootProps, "asChild">, RadioGroupVariantProps {
  label?: React.ReactNode;
  /**
   * @default "medium"
   */
  labelWeight?: SeedRadioGroupField.LabelProps["weight"];
  indicator?: React.ReactNode;
  showRequiredIndicator?: boolean;

  description?: React.ReactNode;
  errorMessage?: React.ReactNode;
}

/**
 * @see https://seed-design.io/react/components/radio-group
 */
export const RadioGroup = React.forwardRef<HTMLDivElement, RadioGroupProps>(
  (
    {
      label,
      labelWeight,
      indicator,
      showRequiredIndicator,

      description,
      errorMessage,

      children,

      ...props
    },
    ref,
  ) => {
    const [variantProps, restProps] = radioGroup.splitVariantProps(props);

    if (
      process.env.NODE_ENV !== "production" &&
      !label &&
      !restProps["aria-label"] &&
      !restProps["aria-labelledby"]
    ) {
      console.warn(
        "RadioGroup component requires a `label`, `aria-label` or `aria-labelledby` attribute.",
      );
    }

    const slots = resolveFieldSlots({
      label,
      indicator,
      description,
      errorMessage,
      invalid: restProps.invalid,
    });

    return (
      <SeedRadioGroupField.Root ref={ref} {...restProps}>
        {slots.header && (
          <SeedRadioGroupField.Header>
            <SeedRadioGroupField.Label weight={labelWeight}>
              {label}
              {showRequiredIndicator && <SeedRadioGroupField.RequiredIndicator />}
              {indicator && (
                <SeedRadioGroupField.IndicatorText>{indicator}</SeedRadioGroupField.IndicatorText>
              )}
            </SeedRadioGroupField.Label>
          </SeedRadioGroupField.Header>
        )}
        <SeedRadioGroup.Root {...variantProps}>{children}</SeedRadioGroup.Root>
        {slots.footer && (
          <SeedRadioGroupField.Footer>
            {slots.description === "visible" && (
              <SeedRadioGroupField.Description>{description}</SeedRadioGroupField.Description>
            )}
            {slots.description === "assistive" && (
              <VisuallyHidden asChild>
                <SeedRadioGroupField.Description>{description}</SeedRadioGroupField.Description>
              </VisuallyHidden>
            )}
            {slots.errorMessage && (
              <SeedRadioGroupField.ErrorMessage>
                <PrefixIcon svg={<IconExclamationmarkCircleFill />} />
                {errorMessage}
              </SeedRadioGroupField.ErrorMessage>
            )}
          </SeedRadioGroupField.Footer>
        )}
      </SeedRadioGroupField.Root>
    );
  },
);
RadioGroup.displayName = "RadioGroup";

export interface RadioGroupItemProps extends Omit<
  SeedRadioGroup.ItemProps,
  "children" | "asChild"
> {
  label?: React.ReactNode;

  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;

  rootRef?: React.Ref<HTMLLabelElement>;
}

/**
 * @see https://seed-design.io/react/components/radio-group
 */
export const RadioGroupItem = React.forwardRef<HTMLInputElement, RadioGroupItemProps>(
  ({ label, inputProps, rootRef, ...otherProps }, ref) => {
    return (
      <SeedRadioGroup.Item ref={rootRef} {...otherProps}>
        <SeedRadioGroup.ItemControl>
          <SeedRadioGroup.ItemIndicator
            checked={
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="12" fill="currentColor" />
              </svg>
            }
          />
        </SeedRadioGroup.ItemControl>
        {label && <SeedRadioGroup.ItemLabel>{label}</SeedRadioGroup.ItemLabel>}
        <SeedRadioGroup.ItemHiddenInput ref={ref} {...inputProps} />
      </SeedRadioGroup.Item>
    );
  },
);
RadioGroupItem.displayName = "RadioGroupItem";

export interface RadiomarkProps extends Omit<
  SeedRadioGroup.ItemControlProps,
  "children" | "asChild"
> {}

/**
 * @see https://seed-design.io/react/components/radio-group
 */
export const Radiomark = React.forwardRef<HTMLDivElement, RadiomarkProps>((props, ref) => {
  return (
    <SeedRadioGroup.ItemControl ref={ref} {...props}>
      <SeedRadioGroup.ItemIndicator
        checked={
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="12" fill="currentColor" />
          </svg>
        }
      />
    </SeedRadioGroup.ItemControl>
  );
});
Radiomark.displayName = "Radiomark";

/**
 * @deprecated Use `Radiomark` instead. Will be removed in @seed-design/react@2.0.0.
 */
export const RadioMark = Radiomark;

/**
 * @deprecated Use `RadiomarkProps` instead. Will be removed in @seed-design/react@2.0.0.
 */
export type RadioMarkProps = RadiomarkProps;
