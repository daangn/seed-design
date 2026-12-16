import { checkbox, type CheckboxVariantProps } from "@seed-design/css/recipes/checkbox";
import { checkmark, type CheckmarkVariantProps } from "@seed-design/css/recipes/checkmark";
import { splitMultipleVariantsProps } from "../../utils/splitMultipleVariantsProps";
import { mergeProps } from "@seed-design/dom-utils";
import { Checkbox as CheckboxPrimitive, useCheckboxContext } from "@seed-design/react-checkbox";
import { Primitive, type PrimitiveProps } from "@seed-design/react-primitive";
import clsx from "clsx";
import { forwardRef } from "react";
import { createSlotRecipeContext } from "../../utils/createSlotRecipeContext";
import { createWithStateProps } from "../../utils/createWithStateProps";
import { withScaleFeedback } from "../../utils/withScaleFeedback";
import { InternalIcon } from "../private/Icon";
import { useInheritedFieldState } from "../../utils/useInheritedFieldState";
import { useFieldInputHandlers } from "../../utils/useFieldInputHandlers";
import { createRecipeContext } from "../../utils/createRecipeContext";
import {
  checkboxGroup,
  type CheckboxGroupVariantProps,
} from "@seed-design/css/recipes/checkbox-group";

const { withContext: withGroupContext } = createRecipeContext(checkboxGroup);
const { ClassNamesProvider, withContext } = createSlotRecipeContext(checkbox);

const {
  withProvider: withCheckmarkProvider,
  useClassNames: useCheckmarkClassNames,
  PropsProvider: CheckmarkPropsProvider,
} = createSlotRecipeContext(checkmark);

const withStateProps = createWithStateProps([useCheckboxContext]);

////////////////////////////////////////////////////////////////////////////////////

export interface CheckboxGroupProps
  extends CheckboxGroupVariantProps, PrimitiveProps, React.HTMLAttributes<HTMLDivElement> {}

export const CheckboxGroup = withGroupContext<HTMLDivElement, CheckboxGroupProps>(Primitive.div);

////////////////////////////////////////////////////////////////////////////////////

export interface CheckboxRootProps
  extends CheckboxVariantProps, CheckmarkVariantProps, CheckboxPrimitive.RootProps {}

export interface CheckboxRootPrimitiveProps extends CheckboxPrimitive.RootProps {}

export const CheckboxRoot = Object.assign(
  forwardRef<HTMLLabelElement, CheckboxRootProps>(
    ({ className, disabled, invalid, required, ...props }, ref) => {
      const [{ checkbox: checkboxVariantProps, checkmark: checkmarkVariantProps }, otherProps] =
        splitMultipleVariantsProps(props, { checkbox, checkmark });

      const fieldState = useInheritedFieldState({ disabled, invalid, required });
      const fieldAwareProps = useFieldInputHandlers(otherProps);

      const classNames = checkbox(checkboxVariantProps);

      return (
        <CheckmarkPropsProvider value={checkmarkVariantProps}>
          <ClassNamesProvider value={classNames}>
            <CheckboxPrimitive.Root
              ref={ref}
              className={clsx(classNames.root, className)}
              disabled={fieldState.disabled}
              invalid={fieldState.invalid}
              required={fieldState.required}
              {...fieldAwareProps}
            />
          </ClassNamesProvider>
        </CheckmarkPropsProvider>
      );
    },
  ),
  {
    Primitive: CheckboxPrimitive.Root,
  },
);

////////////////////////////////////////////////////////////////////////////////////

/**
 * CheckboxControl은 Checkbox.Root.Primitive에 checkmark.root 스타일을 결합합니다.
 * variant와 함께 Checkbox.Control을 단독으로 사용할 수 있습니다.
 */

export interface CheckboxControlProps
  extends CheckmarkVariantProps, CheckboxPrimitive.ControlProps {}

export const CheckboxControl = withScaleFeedback(
  withCheckmarkProvider<HTMLDivElement, CheckboxControlProps>(CheckboxPrimitive.Control, "root"),
);

////////////////////////////////////////////////////////////////////////////////////

export interface CheckboxIndicatorProps extends React.SVGAttributes<SVGSVGElement> {
  /**
   * 체크박스가 선택되지 않았을 때 표시할 아이콘입니다.
   */
  unchecked?: React.ReactNode;

  /**
   * 체크박스가 선택되었을 때 표시할 아이콘입니다.
   */
  checked: React.ReactNode;

  /**
   * 체크박스가 indeterminate 상태일 때 표시할 아이콘입니다.
   */
  indeterminate?: React.ReactNode;
}

export const CheckboxIndicator = forwardRef<SVGSVGElement, CheckboxIndicatorProps>(
  (
    {
      unchecked: uncheckedSvg,
      checked: checkedSvg,
      indeterminate: indeterminateSvg,
      ...otherProps
    },
    ref,
  ) => {
    const { stateProps, checked, indeterminate } = useCheckboxContext();
    const classNames = useCheckmarkClassNames();

    const mergedProps = mergeProps(
      stateProps,
      { className: classNames.icon },
      otherProps as React.HTMLAttributes<HTMLElement>,
    );

    if (indeterminate && !indeterminateSvg) {
      console.warn(
        "CheckboxIndicator: the `indeterminate` prop must be provided when the checkbox is in an indeterminate state.",
      );
    }

    if (indeterminate) return <InternalIcon ref={ref} svg={indeterminateSvg} {...mergedProps} />;
    if (checked) return <InternalIcon ref={ref} svg={checkedSvg} {...mergedProps} />;
    if (uncheckedSvg) return <InternalIcon ref={ref} svg={uncheckedSvg} {...mergedProps} />;
    return null;
  },
);

CheckboxIndicator.displayName = "CheckboxIndicator";

////////////////////////////////////////////////////////////////////////////////////

export interface CheckboxLabelProps extends PrimitiveProps, React.HTMLAttributes<HTMLSpanElement> {}

export const CheckboxLabel = withContext<HTMLDivElement, CheckboxLabelProps>(
  withStateProps(Primitive.span),
  "label",
);

////////////////////////////////////////////////////////////////////////////////////

export interface CheckboxHiddenInputProps extends CheckboxPrimitive.HiddenInputProps {}

export const CheckboxHiddenInput = CheckboxPrimitive.HiddenInput;
