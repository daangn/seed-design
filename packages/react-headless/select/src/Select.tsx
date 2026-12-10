"use client";

import { FloatingFocusManager, FloatingList, FloatingPortal } from "@floating-ui/react";
import { composeRefs } from "@radix-ui/react-compose-refs";
import { FocusScope } from "@radix-ui/react-focus-scope";
import { DismissibleLayer } from "@seed-design/react-dismissible-layer";
import { mergeProps } from "@seed-design/dom-utils";
import { Primitive, type PrimitiveProps } from "@seed-design/react-primitive";
import type React from "react";
import { createContext, forwardRef, useContext } from "react";
import { useSelect, type UseSelectProps } from "./useSelect";
import { SelectProvider, useSelectContext } from "./useSelectContext";
import { useSelectGroup, type UseSelectGroupReturn } from "./useSelectGroup";
import { useSelectItem, type UseSelectItemProps } from "./useSelectItem";
import { SelectItemProvider } from "./useSelectItemContext";

const SelectGroupContext = createContext<UseSelectGroupReturn | null>(null);

export interface SelectRootProps extends UseSelectProps {
  children?: React.ReactNode;
}

export const SelectRoot = ({ children, ...props }: SelectRootProps) => {
  const api = useSelect(props);

  return <SelectProvider value={api}>{children}</SelectProvider>;
};

export interface SelectTriggerProps
  extends PrimitiveProps, React.ButtonHTMLAttributes<HTMLButtonElement> {}

export const SelectTrigger = forwardRef<HTMLButtonElement, SelectTriggerProps>((props, ref) => {
  const api = useSelectContext();

  return (
    <Primitive.button
      ref={composeRefs(api.refs.trigger, ref)}
      {...mergeProps(api.triggerProps, props)}
    />
  );
});

SelectTrigger.displayName = "SelectTrigger";

export interface SelectValueProps extends PrimitiveProps, React.HTMLAttributes<HTMLSpanElement> {}

/**
 * 선택된 값을 렌더링합니다. 표시할 값이 없으면 아무것도 렌더링하지 않습니다(`SelectPlaceholder` 참고).
 * 우선순위는 `children` > 루트 `formatValue` > 기본값(단일·다중 선택 모두 선택 항목의 `textValue`를
 * `", "`로 이어 붙인 값)입니다. 옵션의 `label` 노드는 저절로 표시되지 않으며, 트리거에 노드를
 * 넣으려면 앞의 두 방법을 사용합니다.
 */
export const SelectValue = forwardRef<HTMLSpanElement, SelectValueProps>(
  ({ children, ...props }, ref) => {
    const { displayValue, showPlaceholder } = useSelectContext();

    if (showPlaceholder) return null;

    return (
      <Primitive.span ref={ref} {...props}>
        {children ?? displayValue}
      </Primitive.span>
    );
  },
);

SelectValue.displayName = "SelectValue";

export interface SelectPlaceholderProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLSpanElement> {}

/**
 * 선택된 항목이 없을 때 placeholder를 렌더링합니다. 선택 값과 일치하는 렌더링된 옵션이 없을 때도
 * 사용자에게는 같은 상태로 보이므로 렌더링합니다. 이때 값 자체는 폼 제출을 위해 유지됩니다.
 */
export const SelectPlaceholder = forwardRef<HTMLSpanElement, SelectPlaceholderProps>(
  (props, ref) => {
    const { showPlaceholder } = useSelectContext();

    if (!showPlaceholder) return null;

    return <Primitive.span ref={ref} {...props} />;
  },
);

SelectPlaceholder.displayName = "SelectPlaceholder";

export interface SelectPositionerProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLDivElement> {
  /**
   * 포털을 렌더링할 컨테이너 요소입니다.
   * @default document.body
   */
  container?: React.RefObject<HTMLElement | null>;
}

export const SelectPositioner = forwardRef<HTMLDivElement, SelectPositionerProps>(
  ({ container, ...props }, ref) => {
    const api = useSelectContext();

    return (
      <FloatingPortal root={container ?? undefined}>
        <Primitive.div
          ref={composeRefs(api.refs.positioner, ref)}
          {...mergeProps(api.positionerProps, props)}
        />
      </FloatingPortal>
    );
  },
);

SelectPositioner.displayName = "SelectPositioner";

export interface SelectContentProps extends PrimitiveProps, React.HTMLAttributes<HTMLDivElement> {}

export const SelectContent = forwardRef<HTMLDivElement, SelectContentProps>((props, ref) => {
  const { floatingContext, contentProps, open, setOpen, elementsRef, labelsRef } =
    useSelectContext();

  // DOM focus moves into the content while open (the content carries
  // aria-activedescendant for the highlighted option). Mirrors MenuContent:
  // FloatingFocusManager (disabled while closed — the content stays mounted for
  // exit animations) focuses the content on open, returns focus to the trigger on
  // close, closes on focus-out, and renders portal tab-order guards.
  return (
    <>
      <FloatingFocusManager context={floatingContext} disabled={!open} modal={false}>
        <FloatingList elementsRef={elementsRef} labelsRef={labelsRef}>
          <DismissibleLayer
            enabled={open}
            pressBehavior="drag"
            onEscapeKeyDown={(event) => {
              setOpen(false, { reason: "escapeKeyDown", event });
            }}
            onPressOutside={(event) => {
              setOpen(false, { reason: "interactOutside", event });
            }}
            onFocusOutside={() => {
              // Tab-away closing is handled by FloatingFocusManager (closeOnFocusOut).
            }}
            onCascadeDismiss={({ dismissedParent }) => {
              setOpen(false, { reason: "cascadeDismiss", dismissedParent });
            }}
            exclude={(target) => {
              const reference = floatingContext.refs.reference.current;
              if (!(reference instanceof HTMLElement)) return false;

              return reference.contains(target);
            }}
          >
            <Primitive.div ref={ref} {...mergeProps(contentProps, props)} />
          </DismissibleLayer>
        </FloatingList>
      </FloatingFocusManager>
      {/*
        Holds a Radix FocusScope registration for as long as the listbox is open, so
        parent FocusScopes (Dialog, BottomSheet, Drawer) pause their trap and focus can
        reach content rendered in a portal.

        The scope needs no behavior of its own — trapping and the tab loop stay off and
        both autofocus events are prevented — so all it does is enter Radix's
        focusScopesStack, which is keyed on mount, not on the element it wraps. Hence
        this empty hidden element rather than a wrapper around the content: wrapping
        swaps the element type at the content's position on every open/close, and React
        responds by remounting the whole listbox subtree, handing the exit transition a
        scroll container freshly reset to the top.

        Mounting only while open is what lands it on top of the stack — a permanently
        mounted scope would register at page load, below any Dialog opened later.
      */}
      {open && (
        <FocusScope
          hidden
          trapped={false}
          loop={false}
          onMountAutoFocus={(event) => event.preventDefault()}
          onUnmountAutoFocus={(event) => event.preventDefault()}
        />
      )}
    </>
  );
});

SelectContent.displayName = "SelectContent";

export interface SelectItemProps
  extends UseSelectItemProps, PrimitiveProps, React.HTMLAttributes<HTMLDivElement> {}

export const SelectItem = forwardRef<HTMLDivElement, SelectItemProps>(
  ({ value, disabled, typeaheadLabel, label, textValue, icon, ...restProps }, ref) => {
    const { refs, ...api } = useSelectItem({
      value,
      disabled,
      typeaheadLabel,
      label,
      textValue,
      icon,
    });

    return (
      <SelectItemProvider value={api}>
        <Primitive.div
          ref={composeRefs(refs.item, ref)}
          {...mergeProps(api.rootProps, restProps)}
        />
      </SelectItemProvider>
    );
  },
);

SelectItem.displayName = "SelectItem";

export interface SelectGroupProps extends PrimitiveProps, React.HTMLAttributes<HTMLDivElement> {}

export const SelectGroup = forwardRef<HTMLDivElement, SelectGroupProps>((props, ref) => {
  const group = useSelectGroup();

  return (
    <SelectGroupContext.Provider value={group}>
      <Primitive.div ref={ref} {...mergeProps(group.rootProps, props)} />
    </SelectGroupContext.Provider>
  );
});

SelectGroup.displayName = "SelectGroup";

export interface SelectGroupLabelProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLDivElement> {}

export const SelectGroupLabel = forwardRef<HTMLDivElement, SelectGroupLabelProps>((props, ref) => {
  const group = useContext(SelectGroupContext);
  if (!group) throw new Error("SelectGroupLabel must be used within a SelectGroup");

  // Compose the group's label ref so the group advertises aria-labelledby only
  // while this label is actually rendered (see useSelectGroup).
  return (
    <Primitive.div
      ref={composeRefs(group.refs.label, ref)}
      {...mergeProps(group.labelProps, props)}
    />
  );
});

SelectGroupLabel.displayName = "SelectGroupLabel";

// Unlike sibling hidden inputs (Checkbox/Switch/etc.), this deliberately skips
// `PrimitiveProps` and renders a raw `<select>` instead of `Primitive.select`.
// `asChild` (Radix `Slot`) requires a single child, but the hidden select renders
// multiple `<option>` children alongside native form handlers, so slotting it would
// break — advertising `asChild` here would be a lie. Keep it a plain native element.
export interface SelectHiddenSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {}

/**
 * 현재 값을 반영하는, 화면에 보이지 않는 네이티브 `<select>`입니다. Select가 네이티브 폼
 * 제출(name/required/form)과 자동 완성에 참여하게 합니다.
 */
export const SelectHiddenSelect = forwardRef<HTMLSelectElement, SelectHiddenSelectProps>(
  (props, ref) => {
    const { hiddenSelectProps, hiddenSelectOptions } = useSelectContext();

    return (
      <select ref={ref} {...mergeProps(hiddenSelectProps, props)}>
        {hiddenSelectOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.textValue}
          </option>
        ))}
      </select>
    );
  },
);

SelectHiddenSelect.displayName = "SelectHiddenSelect";
