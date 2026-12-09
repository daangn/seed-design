"use client";

import { ariaAttr, buttonProps, dataAttr, elementProps } from "@seed-design/dom-utils";
import {
  clampPaginationPage,
  createPaginationItems,
  paginationPrimitive,
} from "@seed-design/headless-core";
import { usePrimitive } from "@seed-design/react-use-primitive";
import { useCallback, useEffect, useMemo, useRef } from "react";

export type PaginationVisibleItemCount = 7 | 9;

export type PaginationItem =
  | { type: "page"; page: number }
  | { type: "ellipsis"; side: "start" | "end" };

export type PaginationChangeReason = "page-item" | "previous" | "next" | "constraint";

export interface PaginationChangeDetails {
  reason: PaginationChangeReason;
  previousPage: number;
}

export interface UsePaginationProps {
  /** Controlled current page (1-indexed). */
  page?: number;
  /** Initial page when uncontrolled. */
  defaultPage?: number;
  /** Called when the page changes. */
  onPageChange?: (page: number, details: PaginationChangeDetails) => void;
  /** Total number of pages. */
  totalPages: number;
  /** Total slot budget including previous/next buttons, pages, and ellipses. @default 9 */
  visibleItemCount?: PaginationVisibleItemCount;
  /** Disables all page navigation. @default false */
  disabled?: boolean;
}

export interface UsePaginationReturn {
  page: number;
  totalPages: number;
  items: readonly PaginationItem[];
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  disabled: boolean;
  goToPage: (page: number) => void;
  goToPreviousPage: () => void;
  goToNextPage: () => void;
  rootProps: ReturnType<typeof elementProps>;
  previousButtonProps: ReturnType<typeof buttonProps>;
  nextButtonProps: ReturnType<typeof buttonProps>;
  getPageButtonProps: (page: number) => ReturnType<typeof buttonProps> & {
    "data-current"?: "";
    "data-selected"?: "";
    "data-disabled"?: "";
  };
}

function assertSafeInteger(value: number, name: string) {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`Pagination: ${name}는 안전한 정수여야 합니다.`);
  }
}

function validateProps({
  page,
  defaultPage,
  totalPages,
  visibleItemCount,
}: Pick<UsePaginationProps, "page" | "defaultPage" | "totalPages" | "visibleItemCount">) {
  assertSafeInteger(totalPages, "totalPages");

  if (totalPages < 0) {
    throw new RangeError("Pagination: totalPages는 0 이상의 정수여야 합니다.");
  }

  if (page !== undefined) assertSafeInteger(page, "page");
  if (defaultPage !== undefined) assertSafeInteger(defaultPage, "defaultPage");

  if (visibleItemCount !== 7 && visibleItemCount !== 9) {
    throw new RangeError("Pagination: visibleItemCount는 7 또는 9여야 합니다.");
  }
}

export function usePagination({
  page: pageProp,
  defaultPage = 1,
  onPageChange,
  totalPages,
  visibleItemCount = 9,
  disabled = false,
}: UsePaginationProps): UsePaginationReturn {
  validateProps({ page: pageProp, defaultPage, totalPages, visibleItemCount });

  const { state, api } = usePrimitive(paginationPrimitive, {
    page: pageProp,
    defaultPage,
    onPageChange,
    totalPages,
    visibleItemCount,
    disabled,
  });

  const rawPage = state.page;
  const page = clampPaginationPage(rawPage, totalPages);

  const constraintKeyRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (rawPage === page) {
      constraintKeyRef.current = undefined;
      return;
    }

    const constraintKey = `${rawPage}:${page}`;
    if (constraintKeyRef.current === constraintKey) return;
    constraintKeyRef.current = constraintKey;
    api.setPage(page, { reason: "constraint", previousPage: rawPage });
  }, [api, page, rawPage]);

  const items = useMemo(
    () => createPaginationItems(page, totalPages, visibleItemCount),
    [page, totalPages, visibleItemCount],
  );

  const hasPreviousPage = page > 1;
  const hasNextPage = page < totalPages;

  const goToPage = useCallback(
    (nextPage: number) => {
      api.goToPage(nextPage);
    },
    [api],
  );

  const goToPreviousPage = useCallback(() => {
    api.goToPreviousPage();
  }, [api]);

  const goToNextPage = useCallback(() => {
    api.goToNextPage();
  }, [api]);

  const getPageButtonProps = useCallback(
    (itemPage: number) => {
      assertSafeInteger(itemPage, "getPageButtonProps의 page");

      if (itemPage < 1 || itemPage > totalPages) {
        throw new RangeError(
          "Pagination: getPageButtonProps의 page는 1 이상 totalPages 이하여야 합니다.",
        );
      }

      const current = itemPage === page;

      return buttonProps({
        type: "button",
        disabled,
        "aria-current": current ? "page" : undefined,
        "aria-disabled": ariaAttr(disabled),
        "data-current": dataAttr(current),
        "data-selected": dataAttr(current),
        "data-disabled": dataAttr(disabled),
        onClick(event) {
          if (event.defaultPrevented || current) return;
          goToPage(itemPage);
        },
      });
    },
    [disabled, goToPage, page, totalPages],
  );

  const previousDisabled = disabled || !hasPreviousPage;
  const nextDisabled = disabled || !hasNextPage;

  return {
    page,
    totalPages,
    items,
    hasPreviousPage,
    hasNextPage,
    disabled,
    goToPage,
    goToPreviousPage,
    goToNextPage,
    rootProps: elementProps({
      role: "navigation",
      "aria-disabled": ariaAttr(disabled),
      "data-disabled": dataAttr(disabled),
    }),
    previousButtonProps: buttonProps({
      type: "button",
      disabled: previousDisabled,
      "aria-disabled": ariaAttr(previousDisabled),
      "data-disabled": dataAttr(previousDisabled),
      onClick(event) {
        if (event.defaultPrevented) return;
        goToPreviousPage();
      },
    }),
    nextButtonProps: buttonProps({
      type: "button",
      disabled: nextDisabled,
      "aria-disabled": ariaAttr(nextDisabled),
      "data-disabled": dataAttr(nextDisabled),
      onClick(event) {
        if (event.defaultPrevented) return;
        goToNextPage();
      },
    }),
    getPageButtonProps,
  };
}
