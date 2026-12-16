"use client";

import { ariaAttr, buttonProps, dataAttr, elementProps } from "@seed-design/dom-utils";
import { tablePaginationPrimitive } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { useCallback, useEffect, useMemo, useRef } from "react";

const DEFAULT_VALUE: TablePaginationValue = { page: 1, pageSize: 10 };
const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50] as const;
const EMPTY_PAGE_RANGE_OPTIONS: readonly [] = [];
const MAX_AUTO_PAGE_OPTIONS = 200;

export interface TablePaginationValue {
  /** 1부터 시작하는 현재 페이지입니다. */
  page: number;
  /** 한 페이지에 표시하는 항목 수입니다. */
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
  /** 전체 항목 수입니다. */
  totalItems: number;
  /** 페이지 범위 선택기에 노출할 페이지입니다. 생략하면 200페이지까지는 전체를, 그보다 많으면 첫·마지막·현재 주변 페이지를 자동으로 노출합니다. */
  pageOptions?: readonly number[];
  hasPreviousPage?: never;
  hasNextPage?: never;
  currentPageItemCount?: never;
}

export interface UseTablePaginationUnknownProps extends UseTablePaginationBaseProps {
  totalItems?: never;
  pageOptions?: never;
  /** 이전 페이지가 있는지 서버가 알려주는 값입니다. */
  hasPreviousPage: boolean;
  /** 다음 페이지가 있는지 서버가 알려주는 값입니다. */
  hasNextPage: boolean;
  /** 현재 페이지에 실제로 포함된 항목 수입니다. 없으면 pageSize를 사용하며, pageSize보다 크면 pageSize로 보정합니다. */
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
  /** 페이지 수가 많으면 첫·마지막·현재 주변 페이지로 축약될 수 있습니다. */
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

const tablePaginationParts = /*#__PURE__*/ (() =>
  createReactParts(tablePaginationPrimitive, {
    root: {
      attrs: (state) =>
        elementProps({
          role: "group",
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
  }))();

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

  const root = tablePaginationParts.useRoot({
    value: valueProp,
    defaultValue,
    onValueChange,
    totalItems,
    hasPreviousPage: isTotalKnown ? undefined : props.hasPreviousPage,
    hasNextPage: isTotalKnown ? undefined : props.hasNextPage,
    disabled,
  });

  const { api } = root;
  const rootPart = tablePaginationParts.getPart("root", root);
  const { rawValue, page, pageSize, totalPages, hasPreviousPage, hasNextPage } = rootPart.state;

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

  if (totalItems !== undefined && totalPages !== undefined) {
    range = createKnownRange(page, pageSize, totalItems);
  } else {
    const unknownProps = props as UseTablePaginationUnknownProps;
    const currentPageItemCount = Math.min(unknownProps.currentPageItemCount ?? pageSize, pageSize);
    range = createRange(page, pageSize, currentPageItemCount);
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
    rootProps: rootPart.props as ReturnType<typeof elementProps>,
    previousButtonProps: tablePaginationParts.getPart("previousButton", root).props as ReturnType<
      typeof buttonProps
    >,
    nextButtonProps: tablePaginationParts.getPart("nextButton", root).props as ReturnType<
      typeof buttonProps
    >,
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
