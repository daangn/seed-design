"use client";

import {
  IconCheckmarkFatFill,
  IconExclamationmarkCircleFill,
} from "@karrotmarket/react-monochrome-icon";
import {
  RadioSelectBox as SeedRadioSelectBox,
  CheckSelectBox as SeedCheckSelectBox,
  RadioGroupField as SeedRadioGroupField,
  Fieldset as SeedFieldset,
  PrefixIcon,
  VisuallyHidden,
  resolveFieldSlots,
} from "@seed-design/react";
import {
  selectBoxGroup,
  type SelectBoxGroupVariantProps,
} from "@seed-design/css/recipes/select-box-group";
import { Radiomark, type RadiomarkProps } from "./radio-group";
import * as React from "react";

export interface RadioSelectBoxRootProps
  extends Omit<SeedRadioGroupField.RootProps, "asChild">, SelectBoxGroupVariantProps {
  label?: React.ReactNode;
  /**
   * @default "medium"
   */
  labelWeight?: SeedRadioGroupField.LabelProps["weight"];
  indicator?: React.ReactNode;
  showRequiredIndicator?: boolean;

  description?: React.ReactNode;
  errorMessage?: React.ReactNode;

  /**
   * Number of columns in the grid layout.
   * @default 1
   */
  columns?: SeedRadioSelectBox.GroupProps["columns"];
}

/**
 * @see https://seed-design.io/react/components/select-box
 */
export const RadioSelectBoxRoot = React.forwardRef<HTMLDivElement, RadioSelectBoxRootProps>(
  (
    {
      label,
      labelWeight,
      indicator,
      showRequiredIndicator,

      description,
      errorMessage,

      columns = 1,
      children,

      ...props
    },
    ref,
  ) => {
    const [variantProps, restProps] = selectBoxGroup.splitVariantProps(props);

    if (
      process.env.NODE_ENV !== "production" &&
      !label &&
      !restProps["aria-label"] &&
      !restProps["aria-labelledby"]
    ) {
      console.warn(
        "RadioSelectBoxRoot component requires a `label`, `aria-label` or `aria-labelledby` attribute.",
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
            {/* You might want to put your custom element here */}
          </SeedRadioGroupField.Header>
        )}
        <SeedRadioSelectBox.Group {...variantProps} columns={columns}>
          {children}
        </SeedRadioSelectBox.Group>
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
RadioSelectBoxRoot.displayName = "RadioSelectBoxRoot";

export interface RadioSelectBoxItemProps extends Omit<
  SeedRadioSelectBox.ItemProps,
  "children" | "asChild"
> {
  label: React.ReactNode;
  description?: React.ReactNode;

  prefixIcon?: React.ReactNode;
  suffix?: React.ReactNode;
  footer?: React.ReactNode;

  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
  rootRef?: React.Ref<HTMLLabelElement>;
}

export const RadioSelectBoxItem = React.forwardRef<HTMLInputElement, RadioSelectBoxItemProps>(
  ({ label, description, prefixIcon, suffix, inputProps, rootRef, footer, ...otherProps }, ref) => {
    return (
      <SeedRadioSelectBox.Item ref={rootRef} {...otherProps}>
        <SeedRadioSelectBox.Trigger>
          <SeedRadioSelectBox.HiddenInput ref={ref} {...inputProps} />
          <SeedRadioSelectBox.Content>
            {prefixIcon && <PrefixIcon svg={prefixIcon} />}
            <SeedRadioSelectBox.Body>
              <SeedRadioSelectBox.Label>{label}</SeedRadioSelectBox.Label>
              {description && (
                <SeedRadioSelectBox.Description>{description}</SeedRadioSelectBox.Description>
              )}
            </SeedRadioSelectBox.Body>
          </SeedRadioSelectBox.Content>
          {suffix}
        </SeedRadioSelectBox.Trigger>
        {footer && <SeedRadioSelectBox.Footer>{footer}</SeedRadioSelectBox.Footer>}
      </SeedRadioSelectBox.Item>
    );
  },
);
RadioSelectBoxItem.displayName = "RadioSelectBoxItem";

export interface RadioSelectBoxRadiomarkProps extends RadiomarkProps {}

export const RadioSelectBoxRadiomark = React.forwardRef<
  HTMLDivElement,
  RadioSelectBoxRadiomarkProps
>((props, ref) => {
  return <Radiomark ref={ref} size="medium" tone="neutral" {...props} />;
});
RadioSelectBoxRadiomark.displayName = "RadioSelectBoxRadiomark";

export interface CheckSelectBoxGroupProps
  extends Omit<SeedFieldset.RootProps, "asChild">, SelectBoxGroupVariantProps {
  label?: React.ReactNode;
  /**
   * @default "medium"
   */
  labelWeight?: SeedFieldset.LabelProps["weight"];
  indicator?: React.ReactNode;
  showRequiredIndicator?: boolean;

  description?: React.ReactNode;
  errorMessage?: React.ReactNode;

  /**
   * Number of columns in the grid layout.
   * @default 1
   */
  columns?: SeedCheckSelectBox.GroupProps["columns"];
}

export const CheckSelectBoxGroup = React.forwardRef<HTMLDivElement, CheckSelectBoxGroupProps>(
  (
    {
      label,
      labelWeight,
      indicator,
      showRequiredIndicator,

      description,
      errorMessage,

      columns = 1,
      children,

      ...props
    },
    ref,
  ) => {
    const [variantProps, restProps] = selectBoxGroup.splitVariantProps(props);

    if (
      process.env.NODE_ENV !== "production" &&
      !label &&
      !restProps["aria-label"] &&
      !restProps["aria-labelledby"]
    ) {
      console.warn(
        "CheckSelectBoxGroup component is recommended to have a `label`, `aria-label` or `aria-labelledby` attribute.",
      );
    }

    const slots = resolveFieldSlots({
      label,
      indicator,
      description,
      errorMessage,
      invalid: errorMessage != null,
    });

    return (
      <SeedFieldset.Root ref={ref} {...restProps}>
        {slots.header && (
          <SeedFieldset.Header>
            <SeedFieldset.Label weight={labelWeight}>
              {label}
              {showRequiredIndicator && <SeedFieldset.RequiredIndicator />}
              {indicator && <SeedFieldset.IndicatorText>{indicator}</SeedFieldset.IndicatorText>}
            </SeedFieldset.Label>
            {/* You might want to put your custom element here */}
          </SeedFieldset.Header>
        )}
        <SeedCheckSelectBox.Group {...variantProps} columns={columns}>
          {children}
        </SeedCheckSelectBox.Group>
        {slots.footer && (
          <SeedFieldset.Footer>
            {slots.description === "visible" && (
              <SeedFieldset.Description>{description}</SeedFieldset.Description>
            )}
            {slots.description === "assistive" && (
              <VisuallyHidden asChild>
                <SeedFieldset.Description>{description}</SeedFieldset.Description>
              </VisuallyHidden>
            )}
            {slots.errorMessage && (
              <SeedFieldset.ErrorMessage>
                <PrefixIcon svg={<IconExclamationmarkCircleFill />} />
                {errorMessage}
              </SeedFieldset.ErrorMessage>
            )}
          </SeedFieldset.Footer>
        )}
      </SeedFieldset.Root>
    );
  },
);

export interface CheckSelectBoxProps extends Omit<
  SeedCheckSelectBox.RootProps,
  "children" | "asChild"
> {
  label: React.ReactNode;
  description?: React.ReactNode;

  prefixIcon?: React.ReactNode;
  suffix?: React.ReactNode;
  footer?: React.ReactNode;

  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
  rootRef?: React.Ref<HTMLLabelElement>;
}

/**
 * @see https://seed-design.io/react/components/select-box
 */
export const CheckSelectBox = React.forwardRef<HTMLInputElement, CheckSelectBoxProps>(
  ({ label, description, prefixIcon, suffix, inputProps, rootRef, footer, ...otherProps }, ref) => {
    return (
      <SeedCheckSelectBox.Root ref={rootRef} {...otherProps}>
        <SeedCheckSelectBox.Trigger>
          <SeedCheckSelectBox.HiddenInput ref={ref} {...inputProps} />
          <SeedCheckSelectBox.Content>
            {prefixIcon && <PrefixIcon svg={prefixIcon} />}
            <SeedCheckSelectBox.Body>
              <SeedCheckSelectBox.Label>{label}</SeedCheckSelectBox.Label>
              {description && (
                <SeedCheckSelectBox.Description>{description}</SeedCheckSelectBox.Description>
              )}
            </SeedCheckSelectBox.Body>
          </SeedCheckSelectBox.Content>
          {suffix}
        </SeedCheckSelectBox.Trigger>
        {footer && <SeedCheckSelectBox.Footer>{footer}</SeedCheckSelectBox.Footer>}
      </SeedCheckSelectBox.Root>
    );
  },
);
CheckSelectBox.displayName = "CheckSelectBox";

export interface CheckSelectBoxCheckmarkProps extends Omit<
  SeedCheckSelectBox.CheckmarkControlProps,
  "children" | "asChild"
> {}

export const CheckSelectBoxCheckmark = React.forwardRef<
  HTMLDivElement,
  CheckSelectBoxCheckmarkProps
>((props, ref) => {
  return (
    <SeedCheckSelectBox.CheckmarkControl ref={ref} {...props}>
      <SeedCheckSelectBox.CheckmarkIcon svg={<IconCheckmarkFatFill />} />
    </SeedCheckSelectBox.CheckmarkControl>
  );
});
CheckSelectBoxCheckmark.displayName = "CheckSelectBoxCheckmark";
