"use client";

import {
  buttonProps,
  dataAttr,
  elementProps,
  selectProps,
  visuallyHidden,
} from "@seed-design/dom-utils";
import {
  createSelectPrimitive,
  type DismissDetails,
  type DismissReason,
  type SelectPrimitiveOptions,
} from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { useCallback, useId } from "react";
import type * as React from "react";
import { useSelectFloating, type UseSelectPositioningProps } from "./useSelectFloating";
import { useSelectHighlight } from "./useSelectHighlight";
import type { UseSelectItemProps } from "./useSelectItem";
import { useSelectOptions, type UseSelectOptionsProps } from "./useSelectOptions";

const isSameValue = (a: string[], b: string[]) =>
  a.length === b.length && a.every((entry, index) => entry === b[index]);

interface SelectOpenChangeReasonToDetailMap {
  /** The trigger toggled the listbox — a click on it, or a key that activates it. */
  trigger: { event: MouseEvent | KeyboardEvent };
  /**
   * An option was committed — a click on it, or a keyboard commit on the
   * highlighted one (single-select closes on commit).
   */
  itemSelect: { event: MouseEvent | KeyboardEvent };
  /** Enter/Space with nothing highlighted: dismisses without committing a value. */
  keyboardClose: { event: KeyboardEvent };
  escapeKeyDown: { event: KeyboardEvent };
  interactOutside: { event: PointerEvent | TouchEvent };
  /** Focus left the listbox (Tab away). */
  focusOut: { event: FocusEvent };
  /** A parent layer unmounted and cascade-dismissed this one. */
  cascadeDismiss: { dismissedParent: HTMLElement };
}

// Named after the callback, not the component: unlike Menu/Dialog, Select has a
// second change callback (onValueChange) that may grow details of its own.
// Exported for the sibling hooks that take `setOpen`; it stays off the package's
// public surface, where the shape is reachable through
// `Parameters<NonNullable<UseSelectProps["onOpenChange"]>>[1]`.
export type SelectOpenChangeDetails = {
  [R in keyof SelectOpenChangeReasonToDetailMap]: {
    reason?: R;
  } & SelectOpenChangeReasonToDetailMap[R];
}[keyof SelectOpenChangeReasonToDetailMap];

type SelectOpenChangeReason = keyof SelectOpenChangeReasonToDetailMap;

// `keyboard-close`: Enter or Space closed the list while no item was highlighted.
type SelectDismissReason = DismissReason | "keyboard-close";

const coreReasons = {
  trigger: "trigger",
  itemSelect: "item-select",
  keyboardClose: "keyboard-close",
  escapeKeyDown: "escape",
  interactOutside: "outside-press",
  focusOut: "focus-out",
  cascadeDismiss: "cascade",
} as const satisfies Record<SelectOpenChangeReason, SelectDismissReason>;

type SelectCoreReason = (typeof coreReasons)[SelectOpenChangeReason];

const publicReasons = {
  trigger: "trigger",
  "item-select": "itemSelect",
  "keyboard-close": "keyboardClose",
  escape: "escapeKeyDown",
  "outside-press": "interactOutside",
  "focus-out": "focusOut",
  cascade: "cascadeDismiss",
} as const satisfies Record<SelectCoreReason, SelectOpenChangeReason>;

// Fields other than `reason`, such as `event`, pass through the primitive untouched.
function toCoreDetails(details: SelectOpenChangeDetails) {
  return { ...details, reason: details.reason && coreReasons[details.reason] };
}

function toPublicDetails(details: DismissDetails<SelectDismissReason>): SelectOpenChangeDetails {
  // Every open change reaches the primitive through `toCoreDetails`.
  const { reason, ...rest } = details as ReturnType<typeof toCoreDetails>;
  return { reason: reason && publicReasons[reason], ...rest } as SelectOpenChangeDetails;
}

// Passed to `select` without an event so the close reports no details instead of the
// primitive's default `item-select`; `onOpenChange` recognizes it by identity.
const NO_DETAILS: DismissDetails<SelectDismissReason> = {};

const reactSelectPrimitive = /*#__PURE__*/ (() =>
  createSelectPrimitive<"keyboard-close">()
    .extend("react-select")
    .define({
      api: (_uses, context) => ({
        /**
         * Replaces the value even while `disabled` or `readOnly`, for the hidden native select and
         * closed-trigger typeahead. Ignores a value with the same entries in the same order.
         */
        setValue: (next: string[]) =>
          !isSameValue(context.get().value, next) && context.change("value", next),
      }),
    }))();

const selectParts = /*#__PURE__*/ (() =>
  createReactParts(reactSelectPrimitive, {
    trigger: {
      attrs: ({ open }) => ({
        "aria-haspopup": "listbox",
        "aria-expanded": open,
      }),
    },
    item: {
      attrs: ({ selected }) => ({
        "aria-selected": selected ? "true" : "false",
      }),
    },
  }))();

export interface UseSelectProps
  extends UseSelectPositioningProps, Pick<UseSelectOptionsProps, "formatValue"> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details?: SelectOpenChangeDetails) => void;

  /**
   * 선택된 옵션 값 목록입니다. 빈 배열은 선택된 항목이 없음을 뜻하며, 단일 선택에서는
   * 최대 한 개만 담깁니다.
   */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;

  disabled?: boolean;
  invalid?: boolean;
  readOnly?: boolean;

  /** 폼 제출에 쓰는 숨겨진 네이티브 `<select>`의 이름입니다. */
  name?: string;
  /** 숨겨진 네이티브 `<select>`가 연결될 폼입니다. */
  form?: string;
  /** 숨겨진 네이티브 `<select>`를 필수 입력으로 표시합니다. */
  required?: boolean;

  /**
   * 여러 옵션을 선택할 수 있는지 여부입니다.
   * @default false
   */
  multiple?: boolean;
}

export type UseSelectReturn = ReturnType<typeof useSelect>;

/** @internal */
export type GetItemPropsReturn = ReturnType<UseSelectReturn["getItemProps"]>;

export function useSelect(props: UseSelectProps) {
  const {
    disabled = false,
    invalid = false,
    readOnly = false,
    required = false,
    name,
    form,
    multiple = false,
    formatValue,
    onOpenChange,
  } = props;

  const primitiveOptions: SelectPrimitiveOptions<SelectDismissReason> = {
    value: props.value,
    defaultValue: props.defaultValue,
    onValueChange: props.onValueChange,
    multiple,
    open: props.open,
    defaultOpen: props.defaultOpen,
    onOpenChange:
      onOpenChange &&
      ((nextOpen, details) =>
        details === undefined || details === NO_DETAILS
          ? onOpenChange(nextOpen)
          : onOpenChange(nextOpen, toPublicDetails(details))),
    disabled,
    readOnly,
  };

  const root = selectParts.useRoot(primitiveOptions);
  const { api } = root;
  const { value, open } = root.state;
  const trigger = selectParts.getPart("trigger", root);
  const interactive = !trigger.state.disabled;

  // The single write path for open state; the primitive rejects opening while `disabled` or
  // `readOnly`.
  const setOpen = useCallback(
    (nextOpen: boolean, details?: SelectOpenChangeDetails) => {
      api.setOpen(nextOpen, details && toCoreDetails(details));
    },
    [api],
  );

  const setValue = useCallback(
    (nextValue: string[]) => {
      api.setValue(nextValue);
    },
    [api],
  );

  const id = useId();
  const contentId = `select:${id}:content`;
  const getItemId = (index: number) => `select:${id}:item:${index}`;

  const {
    context: floatingContext,
    status,
    transformOrigin,
    positionerStyle,
    refs,
  } = useSelectFloating({ ...props, open, setOpen });

  const {
    optionRegistry,
    registerOption,
    unregisterOption,
    selectedItems,
    selectedItem,
    showPlaceholder,
    displayValue,
    hiddenSelectOptions,
  } = useSelectOptions({ value, multiple, formatValue });

  const selectValue = useCallback(
    (optionValue: string, event?: MouseEvent | KeyboardEvent) => {
      api.select(optionValue, event ? toCoreDetails({ reason: "itemSelect", event }) : NO_DETAILS);
    },
    [api],
  );

  const {
    activeIndex,
    setActiveIndex,
    selectedIndex,
    elementsRef,
    labelsRef,
    seedHighlight,
    onTriggerKeyDown,
    onContentKeyDown,
  } = useSelectHighlight({
    open,
    interactive,
    multiple,
    value,
    floatingContext,
    setOpen,
    setValue,
    selectValue,
  });

  const handleTriggerClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (event.defaultPrevented) return;

    const details = toCoreDetails({ reason: "trigger", event: event.nativeEvent });

    if (open) {
      api.setOpen(false, details);
      return;
    }

    // detail 0 means a keyboard/assistive-tech activation surfaced as a click
    // (e.g. a screen reader virtual click) — treat it as a keyboard open.
    if (api.setOpen(true, details) && event.detail === 0) seedHighlight();
  };

  const handleHiddenSelectChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setValue(
      multiple
        ? Array.from(event.target.selectedOptions, (option) => option.value)
        : event.target.value === ""
          ? []
          : [event.target.value],
    );
  };

  const handleHiddenSelectInvalid = (event: React.FormEvent<HTMLSelectElement>) => {
    // Native constraint validation must never surface on the hidden select:
    // the UA would focus into the aria-hidden subtree (Chrome blocks the
    // aria-hidden and permanently exposes a nameless duplicate combobox in the
    // accessibility tree) and anchor its bubble to the 1px clip. preventDefault
    // cancels only the reporting step — submission stays blocked by `required`.
    event.preventDefault();

    // Focus lands on the trigger only when this is the form's first invalid
    // control, matching where the UA would have put it (native ordering).
    const select = event.currentTarget;

    const firstInvalid =
      Array.from(select.form?.elements ?? []).find(
        (element) =>
          (element instanceof HTMLInputElement ||
            element instanceof HTMLSelectElement ||
            element instanceof HTMLTextAreaElement) &&
          element.willValidate &&
          !element.validity.valid,
      ) ?? select;

    if (firstInvalid === select) refs.getTriggerElement()?.focus();
  };

  const stateProps = elementProps({
    "data-open": dataAttr(open),
    "data-disabled": dataAttr(disabled),
    "data-invalid": dataAttr(invalid),
    "data-readonly": dataAttr(readOnly),
  });

  const contentStateProps = elementProps({
    "data-open": dataAttr(status === "open" || status === "initial"),
    "data-hidden": dataAttr(status === "unmounted"),
  });

  return {
    open,
    setOpen,
    value,
    setValue,
    multiple,
    selectedItems,
    selectedItem,
    showPlaceholder,
    displayValue,
    formatValue,
    activeIndex,
    selectedIndex,

    disabled,
    invalid,
    readOnly,
    required,
    name,
    form,

    optionRegistry,
    registerOption,
    unregisterOption,
    hiddenSelectOptions,
    selectValue,

    stateProps,
    contentStateProps,

    floatingContext,
    elementsRef,
    labelsRef,

    refs,

    triggerProps: buttonProps({
      type: "button",
      role: "combobox",
      disabled,
      ...trigger.props,
      "aria-controls": contentId,
      "aria-autocomplete": "none",
      // Explicit "false" keeps validation state on the combobox in sync with
      // the hidden select even when off.
      "aria-required": required ? "true" : "false",
      "aria-invalid": invalid ? "true" : "false",
      // readOnly keeps the combobox focusable but refuses to open; expose why.
      ...(readOnly && { "aria-readonly": "true" as const }),
      ...stateProps,
      onKeyDown: onTriggerKeyDown,
      onClick: handleTriggerClick,
    }),

    positionerProps: elementProps({
      ...contentStateProps,
      style: positionerStyle,
    }),

    contentProps: elementProps({
      ...contentStateProps,
      id: contentId,
      role: "listbox",
      // DOM focus moves here while open (FloatingFocusManager picks it up as
      // the first tabbable inside the positioner); the highlighted option is
      // exposed through aria-activedescendant. While closed the content is
      // display:none, so the tabIndex never leaks into the page tab order.
      tabIndex: 0,
      "aria-activedescendant": open && activeIndex != null ? getItemId(activeIndex) : undefined,
      ...(multiple && { "aria-multiselectable": "true" }),
      style: {
        "--seed-select-transform-origin": transformOrigin,
      } as React.CSSProperties,
      onKeyDown: onContentKeyDown,
    }),

    hiddenSelectProps: selectProps({
      "aria-hidden": true,
      tabIndex: -1,
      name,
      form,
      required,
      disabled,
      multiple,
      value: multiple ? value : (value[0] ?? ""),
      style: visuallyHidden,
      onChange: handleHiddenSelectChange,
      onFocus: () => {
        // Label clicks (Field label's htmlFor targets this element), browser
        // extensions, and autofill can land focus here; forward it to the
        // visible trigger.
        refs.getTriggerElement()?.focus({ preventScroll: true });
      },
      onInvalid: handleHiddenSelectInvalid,
    }),

    getItemProps: (itemProps: UseSelectItemProps, index: number) => {
      const item = selectParts.getPart("item", root, { key: itemProps.value });
      const isSelected = item.state.selected;
      const isDisabled = item.state.disabled || (itemProps.disabled ?? false);
      const isHighlighted = activeIndex != null && activeIndex === index;

      const itemStateProps = elementProps({
        "data-highlighted": dataAttr(isHighlighted),
        "data-selected": dataAttr(isSelected),
        "data-disabled": dataAttr(isDisabled),
      });

      return {
        isSelected,
        isDisabled,

        stateProps: itemStateProps,

        rootProps: elementProps({
          ...itemStateProps,
          // index is -1 until FloatingList registration lands; the id follows
          // on the registered render so aria-activedescendant always equals a
          // real option element id.
          ...(index !== -1 && { id: getItemId(index) }),
          role: "option",
          ...item.props,
          "aria-disabled": isDisabled ? "true" : undefined,
          "data-value": itemProps.value,
          onClick(event) {
            if (event.defaultPrevented) return;
            if (isDisabled) return;

            selectValue(itemProps.value, event.nativeEvent);
          },
          onPointerMove(event) {
            // Pointer hover and keyboard navigation share the single highlight;
            // hover never highlights disabled options. Only a real mouse move
            // highlights: a touch tap fires a compatibility mousemove after
            // touchend, and touch scrolling fires pointermove under the finger —
            // both would otherwise leave a highlight stuck as a pressed state.
            if (event.pointerType !== "mouse") return;
            if (isDisabled) return;
            if (index === -1 || activeIndex === index) return;

            setActiveIndex(index);
          },
          onMouseDown(event) {
            // Virtual focus: keep DOM focus on the trigger while pressing options.
            event.preventDefault();
          },
        }),
      };
    },
  };
}
