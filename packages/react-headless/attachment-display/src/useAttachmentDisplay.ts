import { ariaAttr, buttonProps, dataAttr, elementProps } from "@seed-design/dom-utils";
import { createAttachmentDisplayPrimitive } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { useCallback, useId, useState } from "react";
import { getDescriptionId, getErrorMessageId } from "./dom";
import type { DisplayItemEntry, DisplayItemStatusDetails } from "./types";

const attachmentDisplayParts = /*#__PURE__*/ (() =>
  createReactParts(createAttachmentDisplayPrimitive<DisplayItemEntry>(), {
    root: {
      attrs: ({ triggerDisabled, readOnly, invalid }) => ({
        "data-disabled": dataAttr(triggerDisabled),
        "data-readonly": dataAttr(readOnly),
        "data-invalid": dataAttr(invalid),
      }),
    },
    trigger: {
      slot: "root",
      attrs: ({ triggerDisabled, invalid }) => ({
        type: "button",
        disabled: triggerDisabled,
        "aria-invalid": ariaAttr(invalid),
      }),
    },
  }))();

interface UseAttachmentDisplayStateProps {
  entries?: DisplayItemEntry[];
  defaultEntries?: DisplayItemEntry[];
  onEntriesChange?: (entries: DisplayItemEntry[]) => void;
}

export interface UseAttachmentDisplayProps extends UseAttachmentDisplayStateProps {
  /**
   * @default false
   */
  disabled?: boolean;
  /**
   * @default false
   */
  invalid?: boolean;
  /**
   * @default false
   */
  readOnly?: boolean;
  /**
   * Values below 1 count as 1. At 1, `addEntries` replaces the entry.
   * @default 1
   */
  maxEntries?: number;
}

export type UseAttachmentDisplayReturn = ReturnType<typeof useAttachmentDisplay>;

export function useAttachmentDisplay({
  disabled = false,
  invalid = false,
  readOnly = false,
  maxEntries = 1,
  ...props
}: UseAttachmentDisplayProps = {}) {
  const id = useId();
  const root = attachmentDisplayParts.useRoot({
    entries: props.entries,
    defaultEntries: props.defaultEntries,
    onEntriesChange: props.onEntriesChange,
    disabled,
    invalid,
    readOnly,
    maxEntries,
  });
  const { api } = root;
  const { entries } = root.state;
  const rootPart = attachmentDisplayParts.getPart("root", root);
  const triggerPart = attachmentDisplayParts.getPart("trigger", root);

  const [isDescriptionRendered, setIsDescriptionRendered] = useState(false);
  const descriptionRef = useCallback((node: HTMLElement | null) => {
    setIsDescriptionRendered(!!node);
  }, []);
  const [isErrorMessageRendered, setIsErrorMessageRendered] = useState(false);
  const errorMessageRef = useCallback((node: HTMLElement | null) => {
    setIsErrorMessageRendered(!!node);
  }, []);

  const ariaDescribedBy =
    [
      isDescriptionRendered ? getDescriptionId(id) : false,
      isErrorMessageRendered ? getErrorMessageId(id) : false,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  const addEntries: (incoming: DisplayItemEntry[]) => void = api.addEntries;
  const removeEntry: (id: string) => void = api.removeEntry;
  const clearEntries: () => void = api.clearEntries;
  const reorderEntry: (fromIndex: number, toIndex: number) => void = api.reorderEntry;
  const updateEntryStatus: (id: string, details: DisplayItemStatusDetails) => void =
    api.updateEntryStatus;

  const stateProps = rootPart.props as ReturnType<typeof elementProps>;

  return {
    entries,
    disabled,
    invalid,
    readOnly,
    maxEntries: rootPart.state.max,
    currentEntryCount: rootPart.state.count,

    addEntries,
    removeEntry,
    reorderEntry,
    clearEntries,
    updateEntryStatus,

    refs: {
      description: descriptionRef,
      errorMessage: errorMessageRef,
    },

    stateProps,

    triggerProps: buttonProps({
      ...stateProps,
      ...triggerPart.props,
      "aria-describedby": ariaDescribedBy,
    }) as Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "color">,

    descriptionProps: elementProps({
      ...stateProps,
      id: getDescriptionId(id),
    }),

    errorMessageProps: elementProps({
      ...stateProps,
      id: getErrorMessageId(id),
      "aria-live": "polite",
    }),
  };
}
