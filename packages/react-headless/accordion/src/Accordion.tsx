"use client";

import { mergeProps } from "@seed-design/dom-utils";
import { Primitive, type PrimitiveProps } from "@seed-design/react-primitive";
import { composeRefs } from "@radix-ui/react-compose-refs";
import { forwardRef } from "react";
import type * as React from "react";
import { useAccordion, type UseAccordionProps } from "./useAccordion";
import { useAccordionItem, type UseAccordionItemProps } from "./useAccordionItem";
import { AccordionProvider } from "./useAccordionContext";
import { AccordionItemProvider, useAccordionItemContext } from "./useAccordionItemContext";

////////////////////////////////////////////////////////////////////////////////////

export interface AccordionRootProps
  extends
    UseAccordionProps,
    PrimitiveProps,
    Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue"> {}

export const AccordionRoot = forwardRef<HTMLDivElement, AccordionRootProps>((props, ref) => {
  const { multiple, values, defaultValues, onValuesChange, disabled, ...otherProps } = props;

  const api = useAccordion({
    multiple,
    values,
    defaultValues,
    onValuesChange,
    disabled,
  });

  return (
    <AccordionProvider value={api}>
      <Primitive.div ref={ref} {...mergeProps(api.rootProps, otherProps)} />
    </AccordionProvider>
  );
});

AccordionRoot.displayName = "AccordionRoot";

////////////////////////////////////////////////////////////////////////////////////

export interface AccordionItemProps
  extends UseAccordionItemProps, PrimitiveProps, React.HTMLAttributes<HTMLDivElement> {}

export const AccordionItem = forwardRef<HTMLDivElement, AccordionItemProps>((props, ref) => {
  const { value, disabled: itemDisabled, ...rest } = props;

  const itemApi = useAccordionItem({
    value,
    disabled: itemDisabled,
  });

  return (
    <AccordionItemProvider value={itemApi}>
      <Primitive.div ref={ref} {...mergeProps(rest, itemApi.rootProps)} />
    </AccordionItemProvider>
  );
});

AccordionItem.displayName = "AccordionItem";

////////////////////////////////////////////////////////////////////////////////////

export interface AccordionHeaderProps extends React.HTMLAttributes<HTMLHeadingElement> {
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

/**
 * `AccordionHeader`는 `AccordionTrigger`를 감싸 스크린 리더와 문서 개요에 쓰이는
 * 시맨틱 heading 수준을 제공합니다.
 *
 * 요청한 native heading 요소로 렌더링하며, 기본값은 `<h3>`입니다.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/accordion/#wai-ariaroles%2Cstates%2Candproperties
 *   — "The title of each accordion header is contained in an element with role `button`.
 *   Each accordion header `button` is wrapped in an element with role `heading`..."
 */
export const AccordionHeader = forwardRef<HTMLHeadingElement, AccordionHeaderProps>(
  ({ headingLevel = 3, ...props }, ref) => {
    const Comp = `h${headingLevel}` as const;

    return <Comp ref={ref} {...props} />;
  },
);

AccordionHeader.displayName = "AccordionHeader";

////////////////////////////////////////////////////////////////////////////////////

export interface AccordionTriggerProps
  extends PrimitiveProps, React.ButtonHTMLAttributes<HTMLButtonElement> {}

/**
 * `AccordionTrigger`는 `AccordionItem`의 열림·닫힘 상태를 전환합니다.
 * WAI-ARIA accordion 패턴(heading > button)을 지키도록 항상 `AccordionHeader` 안에
 * 두어야 합니다.
 *
 * native `<button>`으로 렌더링하며, `aria-expanded`·`aria-controls`·`aria-disabled`는
 * 내부 collapsible이 자동으로 관리합니다.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/accordion/
 */
export const AccordionTrigger = forwardRef<HTMLButtonElement, AccordionTriggerProps>(
  (props, ref) => {
    const itemApi = useAccordionItemContext();

    return <Primitive.button ref={ref} {...mergeProps(props, itemApi.triggerProps)} />;
  },
);

AccordionTrigger.displayName = "AccordionTrigger";

////////////////////////////////////////////////////////////////////////////////////

export interface AccordionContentProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLDivElement> {}

export const AccordionContent = forwardRef<HTMLDivElement, AccordionContentProps>((props, ref) => {
  const itemApi = useAccordionItemContext();

  return (
    <Primitive.div
      ref={composeRefs(ref, itemApi.refs.content)}
      {...mergeProps(itemApi.contentProps, props)}
    />
  );
});

AccordionContent.displayName = "AccordionContent";
