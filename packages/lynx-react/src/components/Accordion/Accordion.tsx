import * as React from "@lynx-js/react";
import type { ReactElement } from "@lynx-js/react";
import clsx from "clsx";

import {
  AccordionItemProvider,
  AccordionProvider,
  useAccordion,
  useAccordionContext,
  useAccordionItem,
  useAccordionItemContext,
  type UseAccordionProps,
  type UseAccordionReturn,
  type UseAccordionItemProps,
  type UseAccordionItemReturn,
} from "@seed-design/lynx-react-accordion";
import {
  CollapsibleProvider,
  useCollapsibleContent,
  useCollapsibleTrigger,
  type UseCollapsibleTriggerProps,
} from "@seed-design/lynx-react-collapsible";
import {
  accordion,
  accordionSeedTagSpec,
  type AccordionVariantProps,
} from "@seed-design/lynx-css/recipes/accordion";
import { usePressFeedback } from "../../hooks/usePressFeedback";
import type { LynxHostProps, LynxIconElementProps, LynxTextRef, LynxViewRef } from "../../types";
import { toArray } from "../../utils/children";
import { createSlotRecipeContext } from "../../utils/create-slot-recipe-context";
import { InternalIcon } from "../Icon/Icon";
import { useShallowMemo } from "../../utils/use-shallow-memo";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";
import {
  AccessibilityElementScope,
  getAccessibleText,
  useInsideAccessibilityElement,
  useLabelTextAccessibilityProps,
} from "../../utils/accessibility";

/**
 * @platform Lynx
 *
 * Unsupported compared to web:
 * - `asChild`: Lynx has no Slot-based polymorphic rendering
 * - `headingLevel`: Lynx accessibility headings take no level
 * - DOM ARIA and keyboard navigation: replaced by Lynx native accessibility attributes and tap interaction
 * - `size="responsive"`: the Lynx preset does not support viewport media queries
 */

type PublicAccordionVariantProps = Omit<AccordionVariantProps, "open" | "pressed" | "disabled">;

interface StyledAccordionContextValue extends UseAccordionReturn {
  variantProps: PublicAccordionVariantProps;
}

interface StyledAccordionItemContextValue extends UseAccordionItemReturn {
  variantProps: PublicAccordionVariantProps;
}

const AccordionItemPositionContext = React.createContext({ isLast: false });

function useStyledAccordionItemContext(consumer: string): StyledAccordionItemContextValue {
  const context = useAccordionItemContext();

  if (!("variantProps" in context)) {
    throw new Error(`<${consumer}/> must be rendered inside a styled <AccordionItem/>.`);
  }

  return context as StyledAccordionItemContextValue;
}

const { ClassNamesProvider, useClassNames } = createSlotRecipeContext(accordion);

////////////////////////////////////////////////////////////////////////////////////

export interface AccordionRootProps
  extends
    UseAccordionProps,
    PublicAccordionVariantProps,
    Omit<LynxHostProps<"view">, keyof UseAccordionProps | keyof PublicAccordionVariantProps> {}

export const AccordionRoot = React.forwardRef<unknown, AccordionRootProps>((props, ref) => {
  const {
    children,
    className,
    values,
    defaultValues = [],
    onValuesChange,
    disabled = false,
    multiple = false,
    ...restProps
  } = props;

  const [variantPropsInput, nativeProps] = accordion.splitVariantProps(restProps);
  const variantProps = useShallowMemo(variantPropsInput);
  const api = useAccordion({ values, defaultValues, onValuesChange, disabled, multiple });

  const contextValue = React.useMemo<StyledAccordionContextValue>(
    () => ({ ...api, variantProps }),
    [api, variantProps],
  );

  const classes = accordion({ ...variantProps, disabled });
  const items = toArray(children);

  return (
    <AccordionProvider value={contextValue}>
      <view
        {...mergeProps(
          ref ? { ref: ref as LynxViewRef } : {},
          seedTagProps(seedTag(accordionSeedTagSpec, variantProps)),
          nativeProps,
        )}
        className={clsx(classes.root, className)}
      >
        {items.map((item, index) => (
          <AccordionItemPositionContext.Provider
            key={React.isValidElement(item) ? (item.key ?? index) : index}
            value={{ isLast: index === items.length - 1 }}
          >
            {item}
          </AccordionItemPositionContext.Provider>
        ))}
      </view>
    </AccordionProvider>
  );
});

AccordionRoot.displayName = "AccordionRoot";

////////////////////////////////////////////////////////////////////////////////////

export interface AccordionItemProps
  extends UseAccordionItemProps, Omit<LynxHostProps<"view">, keyof UseAccordionItemProps> {}

export const AccordionItem = React.forwardRef<unknown, AccordionItemProps>((props, ref) => {
  const { children, className, value, disabled: itemDisabled, ...nativeProps } = props;
  const api = useAccordionItem({ value, disabled: itemDisabled });
  const rootContext = useAccordionContext();

  if (!("variantProps" in rootContext)) {
    throw new Error("<AccordionItem/> must be rendered inside a styled <AccordionRoot/>.");
  }

  const variantProps = rootContext.variantProps as PublicAccordionVariantProps;

  const contextValue = React.useMemo<StyledAccordionItemContextValue>(
    () => ({ ...api, variantProps }),
    [api, variantProps],
  );

  const { isLast } = React.useContext(AccordionItemPositionContext);
  const { open, disabled } = api;

  const classes = accordion({
    ...variantProps,
    open,
    disabled,
    pressed: false,
  });

  return (
    <AccordionItemProvider value={contextValue}>
      <CollapsibleProvider value={contextValue}>
        <ClassNamesProvider value={classes}>
          <view
            {...mergeProps(ref ? { ref: ref as LynxViewRef } : {}, nativeProps)}
            className={clsx(classes.item, className)}
          >
            {children}
            {!isLast ? (
              <view className={classes.divider} accessibility-elements-hidden={true} />
            ) : null}
          </view>
        </ClassNamesProvider>
      </CollapsibleProvider>
    </AccordionItemProvider>
  );
});

AccordionItem.displayName = "AccordionItem";

////////////////////////////////////////////////////////////////////////////////////

export interface AccordionHeaderProps extends LynxHostProps<"view"> {}

export const AccordionHeader = React.forwardRef<unknown, AccordionHeaderProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const classes = useClassNames();

  return (
    <view
      {...mergeProps(
        { "accessibility-heading": true },
        nativeProps,
        ref ? { ref: ref as LynxViewRef } : {},
      )}
      className={clsx(classes.header, className)}
    >
      {children}
    </view>
  );
});

AccordionHeader.displayName = "AccordionHeader";

////////////////////////////////////////////////////////////////////////////////////

/**
 * `accessibility-value` and `accessibility-traits`, which convey the open and disabled states, always
 * reflect the component state, like `aria-expanded` and `aria-disabled` on the React `AccordionTrigger`.
 * Customize the state text with `expandedAccessibilityValue` and `collapsedAccessibilityValue`.
 */
export interface AccordionTriggerProps
  extends
    Omit<LynxHostProps<"view">, "bindtap" | AccordionTriggerStateAccessibilityKey>,
    Pick<UseCollapsibleTriggerProps, "bindtap"> {
  expandedAccessibilityValue?: string;
  collapsedAccessibilityValue?: string;
}

type AccordionTriggerStateAccessibilityKey = "accessibility-traits" | "accessibility-value";

export const AccordionTrigger = React.forwardRef<unknown, AccordionTriggerProps>((props, ref) => {
  const {
    children,
    className,
    bindtap,
    "accessibility-label": accessibilityLabel,
    expandedAccessibilityValue = "펼쳐짐",
    collapsedAccessibilityValue = "접힘",
    // Omitted from the type, but hyphenated attributes bypass JSX type checks, so drop them at runtime too.
    "accessibility-traits": _accessibilityTraits,
    "accessibility-value": _accessibilityValue,
    ...nativeProps
  } = props as AccordionTriggerProps &
    Partial<Pick<LynxHostProps<"view">, AccordionTriggerStateAccessibilityKey>>;

  const insideAccessibilityElement = useInsideAccessibilityElement();
  const resolvedAccessibilityLabel = accessibilityLabel ?? getAccessibleText(children);

  const { open, disabled, triggerProps } = useCollapsibleTrigger({
    bindtap,
    expandedAccessibilityValue,
    collapsedAccessibilityValue,
    "accessibility-element": nativeProps["accessibility-element"],
    "accessibility-role-description": nativeProps["accessibility-role-description"],
  });

  // usePressFeedback owns the press; the headless touch handlers would track an undelayed one.
  const { bindtouchstart, bindtouchend, bindtouchcancel, ...tapHandlers } = triggerProps;

  const accessibilityElement =
    nativeProps["accessibility-element"] ?? triggerProps["accessibility-element"];

  if (
    process.env.NODE_ENV !== "production" &&
    !insideAccessibilityElement &&
    accessibilityElement === true &&
    !resolvedAccessibilityLabel
  ) {
    console.warn("AccordionTrigger: `accessibility-label` is required when children have no text.");
  }

  const { pressed, pressTriggerProps, scaleFeedbackTargetProps } = usePressFeedback({ disabled });
  const { variantProps } = useStyledAccordionItemContext("AccordionTrigger");

  const classes = accordion({
    ...variantProps,
    open,
    disabled,
    pressed,
  });

  return (
    <ClassNamesProvider value={classes}>
      <view
        {...mergeProps(
          tapHandlers,
          pressTriggerProps,
          { flatten: false, "accessibility-label": resolvedAccessibilityLabel },
          nativeProps,
          ref ? { ref: ref as LynxViewRef } : {},
        )}
        className={clsx(classes.trigger, className)}
      >
        <view className={classes.pressedOverlay} accessibility-elements-hidden={true} />
        <view className={classes.triggerContent} {...scaleFeedbackTargetProps}>
          {accessibilityElement ? (
            <AccessibilityElementScope>{children}</AccessibilityElementScope>
          ) : (
            children
          )}
        </view>
      </view>
    </ClassNamesProvider>
  );
});

AccordionTrigger.displayName = "AccordionTrigger";

////////////////////////////////////////////////////////////////////////////////////

export interface AccordionContentProps extends LynxHostProps<"view"> {}

export const AccordionContent = React.forwardRef<unknown, AccordionContentProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const { contentProps, contentInnerProps } = useCollapsibleContent();
  const classes = useClassNames();

  return (
    <view
      {...mergeProps(contentProps, nativeProps, ref ? { ref: ref as LynxViewRef } : {})}
      className={clsx(classes.content, className)}
    >
      <view className={classes.contentInner} {...contentInnerProps}>
        {children}
      </view>
    </view>
  );
});

AccordionContent.displayName = "AccordionContent";

////////////////////////////////////////////////////////////////////////////////////

export interface AccordionBodyProps extends LynxHostProps<"view"> {}

export const AccordionBody = React.forwardRef<unknown, AccordionBodyProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const classes = useClassNames();

  return (
    <view
      {...mergeProps(ref ? { ref: ref as LynxViewRef } : {}, nativeProps)}
      className={clsx(classes.body, className)}
    >
      {children}
    </view>
  );
});

AccordionBody.displayName = "AccordionBody";

////////////////////////////////////////////////////////////////////////////////////

export interface AccordionTitleProps extends LynxHostProps<"text"> {}

export const AccordionTitle = React.forwardRef<unknown, AccordionTitleProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const classes = useClassNames();
  const labelAccessibilityProps = useLabelTextAccessibilityProps();

  return (
    <text
      {...mergeProps(labelAccessibilityProps, ref ? { ref: ref as LynxTextRef } : {}, nativeProps)}
      className={clsx(classes.title, className)}
    >
      {children}
    </text>
  );
});

AccordionTitle.displayName = "AccordionTitle";

////////////////////////////////////////////////////////////////////////////////////

export interface AccordionDescriptionProps extends LynxHostProps<"text"> {}

export const AccordionDescription = React.forwardRef<unknown, AccordionDescriptionProps>(
  (props, ref) => {
    const { children, className, ...nativeProps } = props;
    const classes = useClassNames();
    const labelAccessibilityProps = useLabelTextAccessibilityProps();

    return (
      <text
        {...mergeProps(
          labelAccessibilityProps,
          ref ? { ref: ref as LynxTextRef } : {},
          nativeProps,
        )}
        className={clsx(classes.description, className)}
      >
        {children}
      </text>
    );
  },
);

AccordionDescription.displayName = "AccordionDescription";

////////////////////////////////////////////////////////////////////////////////////

export interface AccordionPrefixProps extends LynxHostProps<"view"> {}

export const AccordionPrefix = React.forwardRef<unknown, AccordionPrefixProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const classes = useClassNames();

  return (
    <view
      {...mergeProps(ref ? { ref: ref as LynxViewRef } : {}, nativeProps)}
      className={clsx(classes.prefix, className)}
    >
      {children}
    </view>
  );
});

AccordionPrefix.displayName = "AccordionPrefix";

////////////////////////////////////////////////////////////////////////////////////

export interface AccordionSuffixIconProps extends LynxHostProps<"view"> {
  icon?: ReactElement<LynxIconElementProps>;
}

export const AccordionSuffixIcon = React.forwardRef<unknown, AccordionSuffixIconProps>(
  (props, ref) => {
    const { icon, children, className, style, ...nativeProps } = props;
    const { open, disabled } = useAccordionItemContext();
    const classes = useClassNames();
    const mergedClassName = clsx(classes.suffixIcon, className);

    if (icon) {
      return (
        <view
          {...mergeProps(
            { "accessibility-elements-hidden": true },
            ref ? { ref: ref as LynxViewRef } : {},
            nativeProps,
          )}
        >
          <InternalIcon
            icon={icon}
            className={mergedClassName}
            style={style}
            deps={[open, disabled]}
          />
        </view>
      );
    }

    return (
      <view
        {...mergeProps(
          { "accessibility-elements-hidden": true },
          ref ? { ref: ref as LynxViewRef } : {},
          nativeProps,
        )}
        className={mergedClassName}
        style={style}
      >
        {children}
      </view>
    );
  },
);

AccordionSuffixIcon.displayName = "AccordionSuffixIcon";
