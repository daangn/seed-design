"use client";

import { ariaAttr, buttonProps, dataAttr, elementProps } from "@seed-design/dom-utils";
import {
  clampTablePaginationPage,
  getTablePaginationTotalPages,
  tablePaginationPrimitive,
} from "@seed-design/headless-core";
import { usePrimitive } from "@seed-design/react-use-primitive";
import { useCallback, useEffect, useMemo, useRef } from "react";

const DEFAULT_VALUE: TablePaginationValue = { page: 1, pageSize: 10 };
const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50] as const;
const EMPTY_PAGE_RANGE_OPTIONS: readonly [] = [];
const MAX_AUTO_PAGE_OPTIONS = 200;

export interface TablePaginationValue {
  /** 1-indexed current page. */
  page: number;
  /** Number of items shown per page. */
  pageSize: number;
}

export type TablePaginationChangeReason =
  | "previous"
  | "next"
  | "page-range"
  | "page-size"
  | "constraint";

export interface TablePaginationChangeDetails {
  reason: TablePaginationChangeReason;
  previousValue: TablePaginationValue;
}

export interface TablePaginationPageRangeOption {
  page: number;
  start: number;
  end: number;
}

interface UseTablePaginationBaseProps {
  /** Controlled page and page size. */
  value?: TablePaginationValue;
  /** Initial value when uncontrolled. @default { page: 1, pageSize: 10 } */
  defaultValue?: TablePaginationValue;
  /** Called when the page or page size changes. */
  onValueChange?: (value: TablePaginationValue, details: TablePaginationChangeDetails) => void;
  /** Selectable page sizes. @default [10, 25, 50] */
  pageSizeOptions?: readonly number[];
  /** Disables all navigation and selection. @default false */
  disabled?: boolean;
}

export interface UseTablePaginationKnownProps extends UseTablePaginationBaseProps {
  /** Total number of items. */
  totalItems: number;
  /** Pages exposed in the range selector. Defaults to all pages up to 200, or a windowed subset around the current page. */
  pageOptions?: readonly number[];
  hasPreviousPage?: never;
  hasNextPage?: never;
  currentPageItemCount?: never;
}

export interface UseTablePaginationUnknownProps extends UseTablePaginationBaseProps {
  totalItems?: never;
  pageOptions?: never;
  /** Whether a previous page exists according to the server. */
  hasPreviousPage: boolean;
  /** Whether a next page exists according to the server. */
  hasNextPage: boolean;
  /** Actual item count on the current page. Defaults to pageSize and is clamped to pageSize. */
  currentPageItemCount?: number;
}

export type UseTablePaginationProps = UseTablePaginationKnownProps | UseTablePaginationUnknownProps;

interface UseTablePaginationCommonReturn {
  value: TablePaginationValue;
  page: number;
  pageSize: number;
  range: { start: number; end: number };
  pageSizeOptions: readonly number[];
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  disabled: boolean;
  pageRangeSelectDisabled: boolean;
  goToPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  goToPreviousPage: () => void;
  goToNextPage: () => void;
  rootProps: ReturnType<typeof elementProps>;
  previousButtonProps: ReturnType<typeof buttonProps>;
  nextButtonProps: ReturnType<typeof buttonProps>;
}

export interface UseTablePaginationKnownReturn extends UseTablePaginationCommonReturn {
  isTotalKnown: true;
  totalItems: number;
  totalPages: number;
  /** May be truncated to the first, last, and nearby pages when there are many pages. */
  pageRangeOptions: readonly TablePaginationPageRangeOption[];
}

export interface UseTablePaginationUnknownReturn extends UseTablePaginationCommonReturn {
  isTotalKnown: false;
  totalItems: undefined;
  totalPages: undefined;
  pageRangeOptions: readonly [];
  pageRangeSelectDisabled: true;
}

export type UseTablePaginationReturn =
  | UseTablePaginationKnownReturn
  | UseTablePaginationUnknownReturn;

function assertSafeInteger(value: number, name: string) {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`TablePagination: ${name}는 안전한 정수여야 합니다.`);
  }
}

function assertPositiveInteger(value: number, name: string) {
  assertSafeInteger(value, name);

  if (value < 1) {
    throw new RangeError(`TablePagination: ${name}는 1 이상의 정수여야 합니다.`);
  }
}

function validateValue(value: TablePaginationValue | undefined, name: "value" | "defaultValue") {
  if (value === undefined) return;
  assertSafeInteger(value.page, `${name}.page`);
  assertPositiveInteger(value.pageSize, `${name}.pageSize`);
}

function validateOptions(options: readonly number[], name: "pageOptions" | "pageSizeOptions") {
  const seen = new Set<number>();

  for (let index = 0; index < options.length; index += 1) {
    const option = options[index];
    assertPositiveInteger(option, `${name}[${index}]`);

    if (seen.has(option)) {
      throw new RangeError(`TablePagination: ${name}에는 중복 값을 전달할 수 없습니다.`);
    }

    seen.add(option);
  }
}

function createRange(page: number, pageSize: number, itemCount: number) {
  if (itemCount === 0) return { start: 0, end: 0 };

  const offset = (page - 1) * pageSize;
  const start = offset + 1;
  const end = offset + itemCount;

  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(start) || !Number.isSafeInteger(end)) {
    throw new RangeError(
      "TablePagination: page와 pageSize로 계산한 범위가 안전한 정수를 벗어납니다.",
    );
  }

  return { start, end };
}

function createKnownRange(page: number, pageSize: number, totalItems: number) {
  if (totalItems === 0) return { start: 0, end: 0 };
  const offset = (page - 1) * pageSize;

  if (!Number.isSafeInteger(offset)) {
    throw new RangeError(
      "TablePagination: page와 pageSize로 계산한 범위가 안전한 정수를 벗어납니다.",
    );
  }

  return createRange(page, pageSize, Math.min(pageSize, totalItems - offset));
}

function createAutoPageOptions(page: number, totalPages: number) {
  if (totalPages <= MAX_AUTO_PAGE_OPTIONS) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const windowSize = MAX_AUTO_PAGE_OPTIONS - 2;
  const centeredStart = page - Math.floor((windowSize - 1) / 2);
  const windowStart = Math.min(Math.max(centeredStart, 2), totalPages - windowSize);

  return [1, ...Array.from({ length: windowSize }, (_, index) => windowStart + index), totalPages];
}

function validateProps(props: UseTablePaginationProps) {
  validateValue(props.value, "value");
  validateValue(props.defaultValue, "defaultValue");
  validateOptions(props.pageSizeOptions ?? DEFAULT_PAGE_SIZE_OPTIONS, "pageSizeOptions");

  if (props.totalItems !== undefined) {
    assertSafeInteger(props.totalItems, "totalItems");

    if (props.totalItems < 0) {
      throw new RangeError("TablePagination: totalItems는 0 이상의 정수여야 합니다.");
    }

    if (props.pageOptions !== undefined) validateOptions(props.pageOptions, "pageOptions");
    return;
  }

  if (typeof props.hasPreviousPage !== "boolean" || typeof props.hasNextPage !== "boolean") {
    throw new TypeError(
      "TablePagination: 전체 항목 수를 모르는 경우 hasPreviousPage와 hasNextPage가 필요합니다.",
    );
  }

  if (props.currentPageItemCount !== undefined) {
    assertSafeInteger(props.currentPageItemCount, "currentPageItemCount");

    if (props.currentPageItemCount < 0) {
      throw new RangeError("TablePagination: currentPageItemCount는 0 이상의 정수여야 합니다.");
    }
  }
}

export function useTablePagination(
  props: UseTablePaginationKnownProps,
): UseTablePaginationKnownReturn;

export function useTablePagination(
  props: UseTablePaginationUnknownProps,
): UseTablePaginationUnknownReturn;

export function useTablePagination(props: UseTablePaginationProps): UseTablePaginationReturn;

export function useTablePagination(props: UseTablePaginationProps): UseTablePaginationReturn {
  validateProps(props);

  const {
    value: valueProp,
    defaultValue = DEFAULT_VALUE,
    onValueChange,
    pageSizeOptions: pageSizeOptionsProp = DEFAULT_PAGE_SIZE_OPTIONS,
    disabled = false,
  } = props;

  const isTotalKnown = props.totalItems !== undefined;
  const totalItems = isTotalKnown ? props.totalItems : undefined;

  const { state, api } = usePrimitive(tablePaginationPrimitive, {
    value: valueProp,
    defaultValue,
    onValueChange,
    totalItems,
    hasPreviousPage: isTotalKnown ? undefined : props.hasPreviousPage,
    hasNextPage: isTotalKnown ? undefined : props.hasNextPage,
    disabled,
  });

  const rawValue = state.value;

  const totalPages =
    totalItems === undefined
      ? undefined
      : getTablePaginationTotalPages(totalItems, rawValue.pageSize);

  const page = clampTablePaginationPage(rawValue.page, totalPages);
  const pageSize = rawValue.pageSize;

  const value = useMemo(
    () => (rawValue.page === page ? rawValue : { page, pageSize }),
    [page, pageSize, rawValue],
  );

  const constraintKeyRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (rawValue.page === page) {
      constraintKeyRef.current = undefined;
      return;
    }

    const constraintKey = `${rawValue.page}:${rawValue.pageSize}:${page}:${pageSize}`;
    if (constraintKeyRef.current === constraintKey) return;
    constraintKeyRef.current = constraintKey;
    api.setValue(value, { reason: "constraint", previousValue: rawValue });
  }, [api, page, pageSize, rawValue, value]);

  const resolvedPageSizeOptions = useMemo(() => {
    const options = new Set(pageSizeOptionsProp);
    options.add(pageSize);
    return [...options].sort((a, b) => a - b);
  }, [pageSize, pageSizeOptionsProp]);

  const pageRangeOptions = useMemo(() => {
    if (totalItems === undefined || totalPages === undefined) return EMPTY_PAGE_RANGE_OPTIONS;

    const pageOptions = props.pageOptions ?? createAutoPageOptions(page, totalPages);
    const pages = new Set(pageOptions.filter((option) => option <= totalPages));
    pages.add(page);

    return [...pages]
      .sort((a, b) => a - b)
      .map((optionPage) => ({
        page: optionPage,
        ...createKnownRange(optionPage, pageSize, totalItems),
      }));
  }, [page, pageSize, props.pageOptions, totalItems, totalPages]);

  let range: { start: number; end: number };
  let hasPreviousPage: boolean;
  let hasNextPage: boolean;

  if (totalItems !== undefined && totalPages !== undefined) {
    range = createKnownRange(page, pageSize, totalItems);
    hasPreviousPage = totalItems > 0 && page > 1;
    hasNextPage = totalItems > 0 && page < totalPages;
  } else {
    const unknownProps = props as UseTablePaginationUnknownProps;
    const currentPageItemCount = Math.min(unknownProps.currentPageItemCount ?? pageSize, pageSize);
    range = createRange(page, pageSize, currentPageItemCount);
    hasPreviousPage = page > 1 && unknownProps.hasPreviousPage;
    hasNextPage = unknownProps.hasNextPage;
  }

  const goToPage = useCallback(
    (nextPage: number) => {
      api.goToPage(nextPage);
    },
    [api],
  );

  const setPageSize = useCallback(
    (nextPageSize: number) => {
      api.setPageSize(nextPageSize);
    },
    [api],
  );

  const goToPreviousPage = useCallback(() => {
    api.goToPreviousPage();
  }, [api]);

  const goToNextPage = useCallback(() => {
    api.goToNextPage();
  }, [api]);

  const previousDisabled = disabled || !hasPreviousPage;
  const nextDisabled = disabled || !hasNextPage;
  const pageRangeSelectDisabled = !isTotalKnown || disabled || pageRangeOptions.length <= 1;

  const common = {
    value,
    page,
    pageSize,
    range,
    pageSizeOptions: resolvedPageSizeOptions,
    hasPreviousPage,
    hasNextPage,
    disabled,
    pageRangeSelectDisabled,
    goToPage,
    setPageSize,
    goToPreviousPage,
    goToNextPage,
    rootProps: elementProps({
      role: "group",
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
  };

  if (totalItems !== undefined && totalPages !== undefined) {
    return {
      ...common,
      isTotalKnown: true,
      totalItems,
      totalPages,
      pageRangeOptions,
    };
  }

  return {
    ...common,
    isTotalKnown: false,
    totalItems: undefined,
    totalPages: undefined,
    pageRangeOptions: EMPTY_PAGE_RANGE_OPTIONS,
    pageRangeSelectDisabled: true,
  };
}
