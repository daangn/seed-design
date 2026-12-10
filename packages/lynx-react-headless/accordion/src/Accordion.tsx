import * as React from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import {
  CollapsibleContent,
  CollapsibleProvider,
  CollapsibleTrigger,
  type CollapsibleContentProps,
  type CollapsibleTriggerProps,
} from "@seed-design/lynx-react-collapsible";
import { useAccordionRoot } from "./accordionParts.js";
import type { UseAccordionProps } from "./useAccordion.js";
import { AccordionProvider } from "./useAccordionContext.js";
import { AccordionItemProvider } from "./useAccordionItemContext.js";
import { useAccordionItem, type UseAccordionItemProps } from "./useAccordionItem.js";

type ViewProps = IntrinsicElements["view"];

export interface AccordionRootProps
  extends UseAccordionProps, Omit<ViewProps, keyof UseAccordionProps> {}

export const AccordionRoot = React.forwardRef<unknown, AccordionRootProps>((props, ref) => {
  const { children, values, defaultValues, onValuesChange, disabled, multiple, ...nativeProps } =
    props;

  const api = useAccordionRoot(
    { values, defaultValues, onValuesChange, disabled, multiple },
    false,
  );

  return (
    <AccordionProvider value={api}>
      <view {...(ref ? { ref: ref as ViewProps["ref"] } : {})} {...nativeProps}>
        {children}
      </view>
    </AccordionProvider>
  );
});

AccordionRoot.displayName = "AccordionRoot";

export interface AccordionItemProps
  extends UseAccordionItemProps, Omit<ViewProps, keyof UseAccordionItemProps> {}

/** Provides the item's Collapsible state via both `AccordionItemProvider` and `CollapsibleProvider`. */
export const AccordionItem = React.forwardRef<unknown, AccordionItemProps>((props, ref) => {
  const { children, value, disabled, ...nativeProps } = props;
  const api = useAccordionItem({ value, disabled });

  return (
    <AccordionItemProvider value={api}>
      <CollapsibleProvider value={api}>
        <view {...(ref ? { ref: ref as ViewProps["ref"] } : {})} {...nativeProps}>
          {children}
        </view>
      </CollapsibleProvider>
    </AccordionItemProvider>
  );
});

AccordionItem.displayName = "AccordionItem";

export interface AccordionHeaderProps extends ViewProps {}

export const AccordionHeader = React.forwardRef<unknown, AccordionHeaderProps>((props, ref) => {
  const { children, "accessibility-heading": accessibilityHeading = true, ...nativeProps } = props;

  return (
    <view
      accessibility-heading={accessibilityHeading}
      {...nativeProps}
      {...(ref ? { ref: ref as ViewProps["ref"] } : {})}
    >
      {children}
    </view>
  );
});

AccordionHeader.displayName = "AccordionHeader";

type AccordionTriggerStateAccessibilityKey = "accessibility-traits" | "accessibility-value";

/**
 * `accessibility-value` and `accessibility-traits` are owned by the component to reflect open and
 * disabled state (mirroring React `aria-expanded` / `aria-disabled`).
 * Customize state labels with `expandedAccessibilityValue` and `collapsedAccessibilityValue`.
 */
export interface AccordionTriggerProps extends Omit<
  CollapsibleTriggerProps,
  AccordionTriggerStateAccessibilityKey
> {}

/** `CollapsibleTrigger` that toggles the item's open state. */
export const AccordionTrigger = React.forwardRef<unknown, AccordionTriggerProps>((props, ref) => {
  // Hyphenated attributes bypass JSX type checking, so strip them at runtime as well.
  const {
    "accessibility-traits": _accessibilityTraits,
    "accessibility-value": _accessibilityValue,
    ...triggerProps
  } = props as CollapsibleTriggerProps;

  return <CollapsibleTrigger ref={ref} {...triggerProps} />;
});

AccordionTrigger.displayName = "AccordionTrigger";

export interface AccordionContentProps extends CollapsibleContentProps {}

/** `CollapsibleContent` that collapses when the item is closed. */
export const AccordionContent = CollapsibleContent;
