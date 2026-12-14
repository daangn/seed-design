import type { TabsTrigger } from "@seed-design/headless-core";

/* ID -----------------------------------------------------------------------
-------------------------------------------------------------------------------- */

export const getTriggerId = (value: string, id: string) => `tabs:${value}:${id}:trigger-root`;
export const getListId = (id: string) => `tabs:${id}:list`;
export const getContentId = (value: string, id: string) => `tabs:${value}:${id}:content`;

/* Query -----------------------------------------------------------------------
-------------------------------------------------------------------------------- */

export const getTriggerByValue = (listEl: HTMLElement, value: string): HTMLElement | null => {
  return listEl.querySelector(`[data-value="${value}"]`);
};

export const getTriggers = (listEl: HTMLElement): TabsTrigger[] =>
  Array.from(listEl.children).flatMap((child) => {
    const value = child.getAttribute("data-value");
    return value ? [{ value, disabled: child.hasAttribute("aria-disabled") }] : [];
  });

/** Values of the tab panels the list owns, in document order. */
export const getContentValues = (listEl: HTMLElement, listId: string): string[] => {
  const root = listEl.getRootNode() as Document | ShadowRoot;
  return Array.from(root.querySelectorAll('[role="tabpanel"]')).flatMap((panel) => {
    const value = panel.getAttribute("data-value");
    return value && panel.getAttribute("data-ownedby") === listId ? [value] : [];
  });
};

/* Prevent Drag -----------------------------------------------------------------------
-------------------------------------------------------------------------------- */

const PREVENT_DRAG_ATTRIBUTE = "data-embla-prevent-drag";

export const tabsCarouselPreventDrag = {
  [PREVENT_DRAG_ATTRIBUTE]: "",
};

export const isDragPrevented = (el: HTMLElement): boolean => {
  return el.closest(`[${PREVENT_DRAG_ATTRIBUTE}]`) != null;
};
