import { useSize } from "@radix-ui/react-use-size";
import { ariaAttr, buttonProps, dataAttr, elementProps } from "@seed-design/dom-utils";
import { tabsContentValues, tabsPrimitive, type TabsTrigger } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import type * as React from "react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useState } from "react";
import * as dom from "./dom";
import { getEnabledValues, scrollTabIntoView, stepEnabledValue } from "./utils";
import { useIsSSR } from "./useIsSSR";
import { useSupports } from "@seed-design/react-supports";

// React 18 warns when `useLayoutEffect` runs during server rendering.
const useIsomorphicLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

const tabsParts = /*#__PURE__*/ (() =>
  createReactParts(tabsPrimitive, {
    trigger: {
      attrs: ({ selected }) => ({
        "data-selected": dataAttr(selected),
        "aria-selected": ariaAttr(selected),
      }),
    },
    content: {
      attrs: ({ selected }) => ({
        "aria-selected": ariaAttr(selected),
        "aria-hidden": !selected,
        "data-selected": dataAttr(selected),
      }),
    },
  }))();

function sameTriggers(a: readonly TabsTrigger[], b: readonly TabsTrigger[]) {
  return (
    a.length === b.length &&
    a.every((trigger, index) => {
      const other = b[index];
      return trigger.value === other?.value && trigger.disabled === other.disabled;
    })
  );
}

function sameValues(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

export interface UseTabsStateProps {
  value?: string;

  defaultValue?: string;

  onValueChange?: (value: string) => void;
}

function useTabsState(props: UseTabsStateProps, id: string) {
  const root = tabsParts.useRoot({
    value: props.value,
    defaultValue: props.defaultValue,
    onValueChange: props.onValueChange,
  });
  const { api } = root;
  const { value } = root.state;

  const [interactionState, setInteractionState] = useState<"idle" | "focused">("idle");

  const [focusedValue, setFocusedValue] = useState<string | null>(null);
  const [isFocusVisible, setIsFocusVisible] = useState(false);
  const isFocusVisibleSupported = useSupports("selector(:focus-visible)");

  const [listEl, listRef] = useState<HTMLElement | null>(null);
  const [selectedTriggerEl, setSelectedTriggerEl] = useState<HTMLElement | null>(null);
  const selectedTriggerSize = useSize(selectedTriggerEl);

  // Trigger order, trigger `disabled`, and carousel slide order live in the DOM. Read them after
  // every commit of the root; the state changes only when they do.
  const [triggers, setTriggers] = useState<TabsTrigger[]>([]);
  const [carouselContentValues, setCarouselContentValues] = useState<string[]>([]);

  useIsomorphicLayoutEffect(() => {
    if (!listEl) return;
    const nextTriggers = dom.getTriggers(listEl);
    const nextContentValues = dom.getCarouselContentValues(listEl, id);
    setTriggers((current) => (sameTriggers(current, nextTriggers) ? current : nextTriggers));
    setCarouselContentValues((current) =>
      sameValues(current, nextContentValues) ? current : nextContentValues,
    );
  });

  const enabledValues = useMemo(() => getEnabledValues(triggers), [triggers]);
  // Without a carousel, a content index counts the enabled triggers, so it does not depend on
  // which contents are rendered.
  const contentValues = useMemo(
    () =>
      carouselContentValues.length > 0
        ? tabsContentValues(carouselContentValues, triggers)
        : enabledValues,
    [carouselContentValues, triggers, enabledValues],
  );
  const contentIndex = value === undefined ? -1 : contentValues.indexOf(value);

  const isTriggerDisabled = useCallback(
    (triggerValue: string) =>
      triggers.some((trigger) => trigger.value === triggerValue && trigger.disabled),
    [triggers],
  );

  // Scroll selected tab into view when it changes
  // TODO: this implementation is temporary, we should create some sort of hook or plugin system
  //       to allow users to customize the scroll behavior.
  useEffect(() => {
    if (selectedTriggerEl && listEl) {
      scrollTabIntoView(selectedTriggerEl, listEl);
    }
  }, [selectedTriggerEl, listEl]);

  const focusTriggerByValue = useCallback(
    (value: string) => {
      if (listEl) {
        dom.getTriggerByValue(listEl, value)?.focus();
      }
    },
    [listEl],
  );

  const setValue = useCallback(
    (next: string) => {
      api.setValue(next);
    },
    [api],
  );

  const focused = interactionState === "focused";

  const moveFocusedSelection = useCallback(
    (target: string | undefined) => {
      if (!focused) return;
      if (target !== undefined) {
        api.setValue(target);
        focusTriggerByValue(target);
      }
      if (isFocusVisibleSupported) {
        setIsFocusVisible(true);
      }
    },
    [focused, api, focusTriggerByValue, isFocusVisibleSupported],
  );

  const stepFocusedSelection = useCallback(
    (step: 1 | -1) => {
      if (!focused) return;
      const target = stepEnabledValue(enabledValues, value, step);
      if (target !== undefined) {
        api.setValue(target);
      }
      if (isFocusVisibleSupported) {
        setIsFocusVisible(true);
      }
    },
    [focused, enabledValues, value, api, isFocusVisibleSupported],
  );

  const tabFocusEvent = useCallback(
    (value: string) => {
      setFocusedValue(value);
      if (interactionState === "idle") {
        setInteractionState("focused");
      }
    },
    [interactionState],
  );

  const tabBlurEvent = useCallback(() => {
    if (interactionState === "focused") {
      setFocusedValue(null);
      setInteractionState("idle");
    }
  }, [interactionState]);

  const tabClickEvent = useCallback(
    (value: string) => {
      api.setValue(value);
      if (interactionState === "idle") {
        setInteractionState("focused");
      }
    },
    [interactionState, api],
  );

  const setContentIndexEvent = useCallback(
    (index: number) => {
      const valueFromIndex = contentValues[index];
      if (valueFromIndex === undefined) return;
      api.setValue(valueFromIndex);
    },
    [api, contentValues],
  );

  const selectNextEvent = useCallback(() => stepFocusedSelection(1), [stepFocusedSelection]);
  const selectPrevEvent = useCallback(() => stepFocusedSelection(-1), [stepFocusedSelection]);

  const events = {
    arrowPrev: () => moveFocusedSelection(stepEnabledValue(enabledValues, value, -1)),
    arrowNext: () => moveFocusedSelection(stepEnabledValue(enabledValues, value, 1)),
    home: () => moveFocusedSelection(enabledValues[0]),
    end: () => moveFocusedSelection(enabledValues[enabledValues.length - 1]),
    tabFocus: tabFocusEvent,
    tabBlur: tabBlurEvent,
    tabClick: tabClickEvent,

    setValue,
    selectNext: selectNextEvent,
    selectPrev: selectPrevEvent,
    setContentIndex: setContentIndexEvent,

    setIsFocusVisible,

    setSelectedTriggerEl,
  };

  const refs = useMemo(
    () => ({
      list: listRef,
    }),
    [],
  );

  // `left` is measured from the list's content box: a change in the list's padding alone, such as
  // a safe area inset moving, can't be observed, so styles add the padding back instead.
  const triggerRect = useMemo(
    () => ({
      width: selectedTriggerSize?.width ?? selectedTriggerEl?.offsetWidth ?? 0,
      left:
        selectedTriggerEl && listEl
          ? selectedTriggerEl.offsetLeft - Number.parseFloat(getComputedStyle(listEl).paddingLeft)
          : 0,
    }),
    [selectedTriggerSize, selectedTriggerEl, listEl],
  );

  const isSSR = useIsSSR();

  return {
    root,
    refs,
    interactionState,
    value,
    isSSR,
    triggerRect,
    focusedValue,
    isFocusVisible,
    contentIndex,
    isTriggerDisabled,
    events,
    isFocusVisibleSupported,
  };
}

export interface UseTabsProps extends UseTabsStateProps {
  orientation?: "horizontal" | "vertical";
}

export interface UseTabsTriggerProps {
  value: string;

  disabled?: boolean;
}

export interface UseTabsContentProps {
  value: string;
}

export type UseTabsReturn = ReturnType<typeof useTabs>;

export type GetTriggerPropsReturn = ReturnType<UseTabsReturn["getTriggerProps"]>;

export function useTabs(props: UseTabsProps) {
  const autoId = useId();
  const listId = dom.getListId(autoId);
  const {
    root,
    refs,
    interactionState,
    value,
    isSSR,
    events,
    triggerRect,
    focusedValue,
    isFocusVisible,
    contentIndex,
    isTriggerDisabled,
    isFocusVisibleSupported,
  } = useTabsState(props, autoId);
  const { orientation = "horizontal" } = props;
  const focused = interactionState === "focused";

  const stateProps = useMemo(
    () =>
      elementProps({
        "data-orientation": orientation,
        "data-focus": dataAttr(focused),
        "data-ssr": dataAttr(isSSR),
      }),
    [orientation, focused, isSSR],
  );

  return {
    refs,
    value,
    contentIndex,
    triggerRect,
    isTriggerDisabled,

    selectNext: events.selectNext,
    selectPrev: events.selectPrev,
    setValue: events.setValue,
    setContentIndex: events.setContentIndex,

    stateProps,

    rootProps: elementProps({
      ...stateProps,
    }),

    listProps: elementProps({
      id: listId,
      role: "tablist",
      "aria-orientation": orientation,
      ...stateProps,

      onKeyDown(event) {
        if (event.defaultPrevented) return;
        if (event.nativeEvent.isComposing) return;

        // TODO: support activationMode="manual"
        switch (event.key) {
          case "ArrowLeft":
            if (orientation !== "horizontal") return;
            event.preventDefault();
            events.arrowPrev();
            break;
          case "ArrowRight":
            if (orientation !== "horizontal") return;
            event.preventDefault();
            events.arrowNext();
            break;
          case "ArrowUp":
            if (orientation !== "vertical") return;
            event.preventDefault();
            events.arrowPrev();
            break;
          case "ArrowDown":
            if (orientation !== "vertical") return;
            event.preventDefault();
            events.arrowNext();
            break;
          case "Home": {
            event.preventDefault();
            events.home();
            break;
          }
          case "End": {
            event.preventDefault();
            events.end();
            break;
          }
        }
      },
    }),

    getTriggerProps: (props: UseTabsTriggerProps) => {
      const { disabled: isDisabled, value: triggerValue } = props;
      const triggerPart = tabsParts.getPart("trigger", root, { key: triggerValue });

      const itemState = {
        isDisabled,
        isSelected: triggerPart.state.selected,
        isFocused: focusedValue === triggerValue,
      };

      const itemStateProps = {
        "data-focus": dataAttr(itemState.isFocused),
        "data-focus-visible": dataAttr(itemState.isFocused && isFocusVisible),
        ...triggerPart.props,
        "data-disabled": dataAttr(itemState.isDisabled),
        "data-ssr": dataAttr(isSSR),
        "aria-disabled": ariaAttr(itemState.isDisabled),
      };

      const ref = (element: HTMLButtonElement | null) => {
        if (element && itemState.isSelected) {
          events.setSelectedTriggerEl(element);
        }
      };

      return {
        ...itemState,

        refs: {
          root: ref,
        },

        stateProps: itemStateProps,

        rootProps: buttonProps({
          id: dom.getTriggerId(triggerValue, autoId),
          role: "tab",
          type: "button",
          disabled: isDisabled,
          tabIndex: itemState.isSelected ? 0 : -1,
          ...itemStateProps,
          "data-value": triggerValue,
          "data-orientation": orientation,
          "data-ownedby": listId,
          "aria-controls": dom.getContentId(triggerValue, autoId),
          onClick(event) {
            if (itemState.isDisabled) return;
            if (event.defaultPrevented) return;
            events.tabClick(triggerValue);
          },
          onFocus(event) {
            events.tabFocus(props.value);
            if (isFocusVisibleSupported) {
              events.setIsFocusVisible(event.target.matches(":focus-visible"));
            }
          },
          onBlur(event) {
            const target = event.relatedTarget as HTMLElement | null;
            if (target?.getAttribute("role") !== "tab") {
              events.tabBlur();
            }
            if (isFocusVisibleSupported) {
              events.setIsFocusVisible(false);
            }
          },
        }),
      };
    },

    getContentProps: (props: UseTabsContentProps) => {
      const { value: contentValue } = props;
      const triggerId = dom.getTriggerId(contentValue, autoId);

      return elementProps({
        id: dom.getContentId(contentValue, autoId),
        tabIndex: -1,

        role: "tabpanel",
        "aria-labelledby": triggerId,
        ...tabsParts.getPart("content", root, { key: contentValue }).props,

        "data-orientation": orientation,
        "data-ownedby": listId,
        "data-ssr": dataAttr(isSSR),
      });
    },

    indicatorProps: elementProps({
      // TODO: `hidden`이 SSR 구간도 덮으므로 indicator의 `data-ssr`은 redundant하다. 이전 headless와
      // `[data-ssr]` 규칙이 빠진 새 CSS가 함께 쓰이면 첫 로드에 indicator가 0에서 미끄러지므로 아직 남겨 둔다.
      ...stateProps,
      // 조상이 `display: none`이면 측정값이 0이 된다. 숨겨 두지 않으면 다시 보일 때 0에서 transition된다.
      ...(triggerRect.width === 0 && { hidden: true }),
      style: {
        "--indicator-left": `${triggerRect.left}px`,
        "--indicator-width": `${triggerRect.width}px`,
      } as React.CSSProperties,
    }),
  };
}
