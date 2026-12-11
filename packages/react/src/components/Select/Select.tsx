"use client";

import {
  Select as SelectPrimitive,
  useSelectContext,
  useSelectItemContext,
} from "@seed-design/react-select";
import { useFieldContext } from "@seed-design/react-field";
import { mergeProps } from "@seed-design/dom-utils";
import { select, type SelectVariantProps } from "@seed-design/css/recipes/select";
import {
  selectTrigger,
  type SelectTriggerVariantProps,
} from "@seed-design/css/recipes/select-trigger";
import { selectItem, type SelectItemVariantProps } from "@seed-design/css/recipes/select-item";
import { Primitive, type PrimitiveProps } from "@seed-design/react-primitive";
import clsx from "clsx";
import * as React from "react";
import { createSlotRecipeContext } from "../../utils/createSlotRecipeContext";
import { createWithStateProps } from "../../utils/createWithStateProps";
import { splitMultipleVariantsProps } from "../../utils/splitMultipleVariantsProps";
import { withContentScale } from "../../utils/withContentScale";
import { InternalIcon, type InternalIconProps } from "../private/Icon";
import { useInheritedFieldState } from "../../utils/useInheritedFieldState";
import { useFieldInputHandlers } from "../../utils/useFieldInputHandlers";

// A select-only combobox spans three specs — the trigger, the floating listbox
// container, and the option rows — each with its own independent states and its own
// variant map. `SelectRoot` seeds defaults for all three, but only the container
// resolves there, since its slots are spread across the portal subtree with no
// single element to own them. The trigger and each option row resolve their own
// recipe, so a per-instance variant can override the root's default.
const {
  ClassNamesProvider: TriggerClassNamesProvider,
  PropsProvider: TriggerPropsProvider,
  useProps: useTriggerProps,
  withContext: withTriggerContext,
  useClassNames: useTriggerClassNames,
} = createSlotRecipeContext(selectTrigger);

const {
  ClassNamesProvider: ContentClassNamesProvider,
  withContext: withContentContext,
  useClassNames: useContentClassNames,
} = createSlotRecipeContext(select);

const {
  ClassNamesProvider: ItemClassNamesProvider,
  PropsProvider: ItemPropsProvider,
  useProps: useItemProps,
  withContext: withItemContext,
  useClassNames: useItemClassNames,
} = createSlotRecipeContext(selectItem);

const withStateProps = createWithStateProps([useSelectContext]);
const withItemStateProps = createWithStateProps([useSelectItemContext]);

////////////////////////////////////////////////////////////////////////////////////

export interface SelectRootProps
  extends
    SelectVariantProps,
    SelectTriggerVariantProps,
    SelectItemVariantProps,
    SelectPrimitive.RootProps {}

// NOTE: `gutter` and `overflowPadding` are specified in Rootage (`select.yaml`,
// both `$dimension.x2`) and generated into `@seed-design/css`, but nothing reads
// them: floating-ui's `offset`/`shift` take numbers, not CSS custom properties,
// so the headless layer falls back to its own `8`. That default stays
// design-system-agnostic on purpose — this layer is the one that owns the
// Rootage binding, so seed the spec values from here when they need to win,
// the way `HelpBubbleRoot` passes `gutter` through `defaultProps`.
export const SelectRoot = ({
  disabled,
  readOnly,
  invalid,
  required,
  ...props
}: SelectRootProps) => {
  const fieldState = useInheritedFieldState({ disabled, readOnly, invalid, required });

  const [
    {
      select: contentVariantProps,
      selectTrigger: triggerVariantProps,
      selectItem: itemVariantProps,
    },
    otherProps,
  ] = splitMultipleVariantsProps(props, { select, selectTrigger, selectItem });

  const contentClassNames = select(contentVariantProps);

  return (
    <ContentClassNamesProvider value={contentClassNames}>
      <TriggerPropsProvider value={triggerVariantProps}>
        <ItemPropsProvider value={itemVariantProps}>
          <SelectPrimitive.Root {...fieldState} {...otherProps} />
        </ItemPropsProvider>
      </TriggerPropsProvider>
    </ContentClassNamesProvider>
  );
};

////////////////////////////////////////////////////////////////////////////////////

export interface SelectTriggerProps
  extends SelectTriggerVariantProps, SelectPrimitive.TriggerProps {}

export const SelectTrigger = withContentScale(
  React.forwardRef<HTMLButtonElement, SelectTriggerProps>(({ className, ...props }, ref) => {
    const [variantProps, otherProps] = selectTrigger.splitVariantProps(props);
    const rootProps = useTriggerProps();

    const classNames = selectTrigger({ ...rootProps, ...variantProps });
    const fieldContext = useFieldContext({ strict: false });
    const fieldAwareProps = useFieldInputHandlers(otherProps);

    // Pull only the field's labelledby/describedby: `useSelect` owns the
    // combobox's aria-invalid/required and native disabled, so we don't merge
    // those from the field (avoids duplicate ownership and aria-disabled on top
    // of the native disabled button).
    const mergedProps = mergeProps(
      fieldContext
        ? {
            "aria-labelledby": fieldContext.inputAriaAttributes["aria-labelledby"],
            "aria-describedby": fieldContext.inputAriaAttributes["aria-describedby"],
          }
        : {},
      fieldAwareProps,
    );

    if (
      process.env.NODE_ENV !== "production" &&
      !fieldContext &&
      !otherProps["aria-label"] &&
      !otherProps["aria-labelledby"]
    ) {
      console.warn(
        "SelectTrigger: Please provide `aria-label` or `aria-labelledby` for accessibility, or put `SelectTrigger` inside a `Field` where a `FieldLabel` is provided.",
      );
    }

    return (
      <TriggerClassNamesProvider value={classNames}>
        <SelectPrimitive.Trigger
          ref={ref}
          className={clsx(classNames.root, className)}
          {...mergedProps}
        />
      </TriggerClassNamesProvider>
    );
  }),
);

SelectTrigger.displayName = "SelectTrigger";

////////////////////////////////////////////////////////////////////////////////////

export interface SelectValueProps extends SelectPrimitive.ValueProps {}

export const SelectValue = withTriggerContext<HTMLSpanElement, SelectValueProps>(
  withStateProps(SelectPrimitive.Value),
  "value",
);

////////////////////////////////////////////////////////////////////////////////////

export interface SelectPlaceholderProps extends SelectPrimitive.PlaceholderProps {}

export const SelectPlaceholder = withTriggerContext<HTMLSpanElement, SelectPlaceholderProps>(
  withStateProps(SelectPrimitive.Placeholder),
  "placeholder",
);

////////////////////////////////////////////////////////////////////////////////////

export interface SelectPrefixIconProps extends React.SVGAttributes<SVGSVGElement> {
  /**
   * 현재 선택이 자체 아이콘을 제공하지 않을 때 표시할 대체 아이콘입니다.
   * 항목이 정확히 하나 선택되면 그 항목의 `icon`이 슬롯을 차지하고, 그 항목에 아이콘이 없거나
   * 선택이 없거나 여러 개일 때 이 아이콘을 표시합니다. 선택한 항목의 아이콘이 우선하므로 여기 넘긴 값이
   * 렌더링되지 않을 수 있어 `svg`가 아니라 `fallback`이라는 이름을 씁니다.
   */
  fallback?: React.ReactNode;
}

export const SelectPrefixIcon = React.forwardRef<SVGSVGElement, SelectPrefixIconProps>(
  ({ fallback, className, ...otherProps }, ref) => {
    const { selectedItem, stateProps } = useSelectContext();
    const classNames = useTriggerClassNames();

    const svg = selectedItem?.icon ?? fallback;
    if (!svg) return null;

    return (
      <InternalIcon
        ref={ref}
        svg={svg}
        className={clsx(classNames.prefixIcon, className)}
        {...stateProps}
        {...otherProps}
      />
    );
  },
);

SelectPrefixIcon.displayName = "SelectPrefixIcon";

export interface SelectSuffixIconProps extends InternalIconProps {}

export const SelectSuffixIcon = withTriggerContext<SVGSVGElement, SelectSuffixIconProps>(
  withStateProps(InternalIcon),
  "suffixIcon",
);

////////////////////////////////////////////////////////////////////////////////////

export interface SelectPositionerProps extends SelectPrimitive.PositionerProps {}

export const SelectPositioner = React.forwardRef<HTMLDivElement, SelectPositionerProps>(
  ({ className, ...props }, ref) => {
    const classNames = useContentClassNames();

    return (
      <SelectPrimitive.Positioner
        ref={ref}
        className={clsx(classNames.positioner, className)}
        {...props}
      />
    );
  },
);

SelectPositioner.displayName = "SelectPositioner";

////////////////////////////////////////////////////////////////////////////////////

export interface SelectContentProps extends SelectPrimitive.ContentProps {}

export const SelectContent = React.forwardRef<HTMLDivElement, SelectContentProps>(
  ({ className, ...otherProps }, ref) => {
    const classNames = useContentClassNames();
    const fieldContext = useFieldContext({ strict: false });
    // DOM focus moves into the listbox while open, so the Field stays focused through it.
    const fieldAwareProps = useFieldInputHandlers(otherProps);

    // Label the listbox popup with the same field label (APG combobox pattern).
    const mergedProps = mergeProps(
      fieldContext
        ? { "aria-labelledby": fieldContext.inputAriaAttributes["aria-labelledby"] }
        : {},
      fieldAwareProps,
    );

    return (
      <SelectPrimitive.Content
        ref={ref}
        className={clsx(classNames.content, className)}
        {...mergedProps}
      />
    );
  },
);

SelectContent.displayName = "SelectContent";

////////////////////////////////////////////////////////////////////////////////////

export interface SelectScrollAreaProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLDivElement> {}

export const SelectScrollArea = withContentContext<HTMLDivElement, SelectScrollAreaProps>(
  Primitive.div,
  "scrollArea",
);

////////////////////////////////////////////////////////////////////////////////////

export interface SelectGroupProps extends SelectPrimitive.GroupProps {}

export const SelectGroup = withContentContext<HTMLDivElement, SelectGroupProps>(
  SelectPrimitive.Group,
  "group",
);

////////////////////////////////////////////////////////////////////////////////////

export interface SelectGroupLabelProps extends SelectPrimitive.GroupLabelProps {}

export const SelectGroupLabel = withContentContext<HTMLDivElement, SelectGroupLabelProps>(
  SelectPrimitive.GroupLabel,
  "groupLabel",
);

////////////////////////////////////////////////////////////////////////////////////

export interface SelectItemProps
  extends SelectItemVariantProps, Omit<SelectPrimitive.ItemProps, "icon"> {
  /**
   * 옵션의 prefix 아이콘입니다. headless item의 위치 중립적인 `icon`으로 전달되어
   * trigger prefix 슬롯에 등록되고, 행에 렌더링되는 스타일 적용 `ItemPrefixIcon`에도 제공됩니다.
   */
  prefixIcon?: React.ReactNode;
}

export const SelectItem = withContentScale(
  React.forwardRef<HTMLDivElement, SelectItemProps>(({ prefixIcon, className, ...props }, ref) => {
    const [variantProps, otherProps] = selectItem.splitVariantProps(props);
    const rootProps = useItemProps();

    const classNames = selectItem({ ...rootProps, ...variantProps });

    return (
      <ItemClassNamesProvider value={classNames}>
        <SelectPrimitive.Item
          ref={ref}
          icon={prefixIcon}
          {...otherProps}
          className={clsx(classNames.root, className)}
        />
      </ItemClassNamesProvider>
    );
  }),
);

SelectItem.displayName = "SelectItem";

////////////////////////////////////////////////////////////////////////////////////

export interface SelectItemPrefixIconProps extends React.SVGAttributes<SVGSVGElement> {
  /**
   * 렌더링할 아이콘을 덮어씁니다. 기본값은 item context에서 읽은 항목 자체의 `icon`이므로
   * 행에는 항목이 등록한 아이콘이 표시됩니다.
   */
  svg?: React.ReactNode;
}

export const SelectItemPrefixIcon = React.forwardRef<SVGSVGElement, SelectItemPrefixIconProps>(
  ({ svg: svgOverride, className, ...otherProps }, ref) => {
    const { icon, stateProps } = useSelectItemContext();
    const classNames = useItemClassNames();

    const svg = svgOverride ?? icon;
    if (!svg) return null;

    return (
      <InternalIcon
        ref={ref}
        svg={svg}
        className={clsx(classNames.prefixIcon, className)}
        {...stateProps}
        {...otherProps}
      />
    );
  },
);

SelectItemPrefixIcon.displayName = "SelectItemPrefixIcon";

////////////////////////////////////////////////////////////////////////////////////

export interface SelectItemBodyProps extends PrimitiveProps, React.HTMLAttributes<HTMLDivElement> {}

export const SelectItemBody = withItemContext<HTMLDivElement, SelectItemBodyProps>(
  withItemStateProps(Primitive.div),
  "body",
);

////////////////////////////////////////////////////////////////////////////////////

export interface SelectItemLabelProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLSpanElement> {}

export const SelectItemLabel = React.forwardRef<HTMLSpanElement, SelectItemLabelProps>(
  ({ children, className, ...otherProps }, ref) => {
    const { label, stateProps } = useSelectItemContext();
    const classNames = useItemClassNames();

    // stateProps stays because the label's disabled style targets its own
    // `data-disabled`.
    return (
      <Primitive.span
        ref={ref}
        className={clsx(classNames.label, className)}
        {...stateProps}
        {...otherProps}
      >
        {children ?? label}
      </Primitive.span>
    );
  },
);

SelectItemLabel.displayName = "SelectItemLabel";

////////////////////////////////////////////////////////////////////////////////////

export interface SelectItemDescriptionProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLSpanElement> {}

export const SelectItemDescription = withItemContext<HTMLSpanElement, SelectItemDescriptionProps>(
  withItemStateProps(Primitive.span),
  "description",
);

////////////////////////////////////////////////////////////////////////////////////

export interface SelectItemIndicatorProps extends React.SVGAttributes<SVGSVGElement> {
  /**
   * 항목이 선택되었을 때 표시할 아이콘입니다.
   */
  selected: React.ReactNode;

  /**
   * 항목이 선택되지 않았을 때 표시할 아이콘입니다.
   */
  unselected?: React.ReactNode;
}

export const SelectItemIndicator = React.forwardRef<SVGSVGElement, SelectItemIndicatorProps>(
  ({ selected: selectedSvg, unselected: unselectedSvg, className, ...otherProps }, ref) => {
    const { isSelected, stateProps } = useSelectItemContext();
    const classNames = useItemClassNames();

    const svg = isSelected ? selectedSvg : unselectedSvg;
    if (!svg) return null;

    return (
      <InternalIcon
        ref={ref}
        svg={svg}
        className={clsx(classNames.indicator, className)}
        {...stateProps}
        {...otherProps}
      />
    );
  },
);

SelectItemIndicator.displayName = "SelectItemIndicator";

////////////////////////////////////////////////////////////////////////////////////

export interface SelectHiddenSelectProps extends SelectPrimitive.HiddenSelectProps {}

export const SelectHiddenSelect = React.forwardRef<HTMLSelectElement, SelectHiddenSelectProps>(
  (props, ref) => {
    const fieldContext = useFieldContext({ strict: false });

    // The field label's `htmlFor` targets the field input id. Carrying that id on
    // the hidden native select — a labelable element whose label activation only
    // focuses, never opens anything — makes label clicks reach the trigger through
    // the hidden select's focus redirect. Associating the label with the trigger
    // button instead would forward label clicks as activation and open the listbox.
    return <SelectPrimitive.HiddenSelect ref={ref} id={fieldContext?.inputProps.id} {...props} />;
  },
);

SelectHiddenSelect.displayName = "SelectHiddenSelect";
