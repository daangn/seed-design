"use client";

import { ariaAttr, buttonProps, dataAttr, elementProps } from "@seed-design/dom-utils";
import { createPaginationItems, paginationPrimitive } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { useCallback, useEffect, useMemo, useRef } from "react";

const navigationButtonAttrs = (disabled: boolean, onClick: () => void) =>
  buttonProps({
    type: "button",
    disabled,
    "aria-disabled": ariaAttr(disabled),
    "data-disabled": dataAttr(disabled),
    onClick(event) {
      if (event.defaultPrevented) return;
      onClick();
    },
  });

const paginationParts = /*#__PURE__*/ (() =>
  createReactParts(paginationPrimitive, {
    root: {
      attrs: (state) =>
        elementProps({
          role: "navigation",
          "aria-disabled": ariaAttr(state.disabled),
          "data-disabled": dataAttr(state.disabled),
        }),
    },
    previousButton: {
      slot: "root",
      attrs: (state, { api }) =>
        navigationButtonAttrs(state.disabled || !state.hasPreviousPage, () => {
          api.goToPreviousPage();
        }),
    },
    nextButton: {
      slot: "root",
      attrs: (state, { api }) =>
        navigationButtonAttrs(state.disabled || !state.hasNextPage, () => {
          api.goToNextPage();
        }),
    },
    // Keyed by the page number of the button.
    pageButton: {
      slot: "root",
      attrs: (state, { api, key }) => {
        const itemPage = Number(key);
        const current = itemPage === state.page;

        return buttonProps({
          type: "button",
          disabled: state.disabled,
          "aria-current": current ? "page" : undefined,
          "aria-disabled": ariaAttr(state.disabled),
          "data-current": dataAttr(current),
          "data-selected": dataAttr(current),
          "data-disabled": dataAttr(state.disabled),
          onClick(event) {
            if (event.defaultPrevented || current) return;
            api.goToPage(itemPage);
          },
        });
      },
    },
  }))();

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
  /** 제어할 현재 페이지입니다. 페이지 번호는 1부터 시작합니다. */
  page?: number;
  /** 비제어 방식으로 사용할 때의 초기 페이지입니다. */
  defaultPage?: number;
  /** 페이지가 바뀔 때 호출됩니다. */
  onPageChange?: (page: number, details: PaginationChangeDetails) => void;
  /** 전체 페이지 수입니다. */
  totalPages: number;
  /** 이전·다음 버튼, 페이지, 생략 표시를 합친 전체 슬롯 수입니다. @default 9 */
  visibleItemCount?: PaginationVisibleItemCount;
  /** 모든 페이지 이동을 비활성화합니다. @default false */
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

  const root = paginationParts.useRoot({
    page: pageProp,
    defaultPage,
    onPageChange,
    totalPages,
    visibleItemCount,
    disabled,
  });

  const { api, state } = root;
  const rootPart = paginationParts.getPart("root", root);
  const { page, rawPage, hasPreviousPage, hasNextPage } = rootPart.state;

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

      // The slot reads only these options, while the options object changes every render.
      const partRoot = { api, state, options: { totalPages, visibleItemCount, disabled } };

      return paginationParts.getPart("pageButton", partRoot, { key: String(itemPage) })
        .props as ReturnType<UsePaginationReturn["getPageButtonProps"]>;
    },
    [api, state, totalPages, visibleItemCount, disabled],
  );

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
    rootProps: rootPart.props as UsePaginationReturn["rootProps"],
    previousButtonProps: paginationParts.getPart("previousButton", root)
      .props as UsePaginationReturn["previousButtonProps"],
    nextButtonProps: paginationParts.getPart("nextButton", root)
      .props as UsePaginationReturn["nextButtonProps"],
    getPageButtonProps,
  };
}
