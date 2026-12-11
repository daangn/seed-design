import { createValue } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export type PaginationVisibleItemCount = 7 | 9;

/** @internal */
export type PaginationItem =
  | { type: "page"; page: number }
  | { type: "ellipsis"; side: "start" | "end" };

/** @internal */
export type PaginationChangeReason = "page-item" | "previous" | "next" | "constraint";

/** @internal */
export interface PaginationChangeDetails {
  reason: PaginationChangeReason;
  previousPage: number;
}

/** @internal */
export interface PaginationPrimitiveOptions {
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number, details: PaginationChangeDetails) => void;
  totalPages: number;
  visibleItemCount?: PaginationVisibleItemCount;
  disabled?: boolean;
}

/** @internal */
export interface PaginationPrimitiveState {
  page: number;
}

/** @internal */
export interface PaginationSlotState {
  page: number;
  rawPage: number;
  totalPages: number;
  items: readonly PaginationItem[];
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  disabled: boolean;
}

function assertSafeInteger(value: number, prefix: string, name: string) {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${prefix}: ${name} must be a safe integer.`);
  }
}

function assertPositiveInteger(value: number, prefix: string, name: string) {
  assertSafeInteger(value, prefix, name);

  if (value < 1) {
    throw new RangeError(`${prefix}: ${name} must be an integer >= 1.`);
  }
}

/** @internal */
export function clampPaginationPage(page: number, totalPages: number): number {
  if (totalPages === 0) return 1;
  return Math.min(Math.max(page, 1), totalPages);
}

function pageItems(start: number, end: number): PaginationItem[] {
  return Array.from({ length: end - start + 1 }, (_, index) => ({
    type: "page",
    page: start + index,
  }));
}

function createCompactItems(page: number, totalPages: number): PaginationItem[] {
  if (page <= 3) {
    return [...pageItems(1, 4), { type: "ellipsis", side: "end" }];
  }

  if (page >= totalPages - 2) {
    return [{ type: "ellipsis", side: "start" }, ...pageItems(totalPages - 3, totalPages)];
  }

  return [
    { type: "ellipsis", side: "start" },
    ...pageItems(page - 1, page + 1),
    { type: "ellipsis", side: "end" },
  ];
}

/** @internal */
export function createPaginationItems(
  page: number,
  totalPages: number,
  visibleItemCount: PaginationVisibleItemCount,
): PaginationItem[] {
  const navigationItemCount = totalPages > 1 ? 2 : 0;
  const availableItemCount = visibleItemCount - navigationItemCount;
  if (totalPages <= availableItemCount) return pageItems(1, totalPages);
  if (availableItemCount === 5) return createCompactItems(page, totalPages);

  const siblingCount = Math.floor((availableItemCount - 5) / 2);
  const edgePageCount = availableItemCount - 2;
  const edgeThreshold = edgePageCount - siblingCount;

  if (page <= edgeThreshold) {
    return [
      ...pageItems(1, edgePageCount),
      { type: "ellipsis", side: "end" },
      { type: "page", page: totalPages },
    ];
  }

  if (page >= totalPages - edgeThreshold + 1) {
    return [
      { type: "page", page: 1 },
      { type: "ellipsis", side: "start" },
      ...pageItems(totalPages - edgePageCount + 1, totalPages),
    ];
  }

  return [
    { type: "page", page: 1 },
    { type: "ellipsis", side: "start" },
    ...pageItems(page - siblingCount, page + siblingCount),
    { type: "ellipsis", side: "end" },
    { type: "page", page: totalPages },
  ];
}

const paginationRootSlot = (
  state: PaginationPrimitiveState,
  options: PaginationPrimitiveOptions,
): PaginationSlotState => {
  const page = clampPaginationPage(state.page, options.totalPages);
  const visibleItemCount = options.visibleItemCount ?? 9;

  return {
    page,
    rawPage: state.page,
    totalPages: options.totalPages,
    items: createPaginationItems(page, options.totalPages, visibleItemCount),
    hasPreviousPage: page > 1,
    hasNextPage: page < options.totalPages,
    disabled: options.disabled ?? false,
  };
};

/** @internal */
export const paginationPrimitive = /*#__PURE__*/ (() =>
  primitive<PaginationPrimitiveOptions>("pagination")
    .use(createValue("page", { fallback: 1 }))
    .define({
      api: ({ page }, { options }) => {
        const changePage = (
          nextPage: number,
          reason: Exclude<PaginationChangeReason, "constraint">,
        ) => {
          const currentOptions = options();
          if (currentOptions.disabled) return false;
          assertSafeInteger(nextPage, "Pagination", "page");
          const currentPage = clampPaginationPage(page.get(), currentOptions.totalPages);
          const constrainedPage = clampPaginationPage(nextPage, currentOptions.totalPages);
          if (constrainedPage === currentPage) return false;
          return page.set(constrainedPage, { reason, previousPage: currentPage });
        };

        return {
          /** Programmatic path used by constraint effects. */
          setPage: page.set,
          goToPage: (nextPage: number) => changePage(nextPage, "page-item"),
          goToPreviousPage: () => {
            const currentOptions = options();
            const currentPage = clampPaginationPage(page.get(), currentOptions.totalPages);
            if (currentPage <= 1) return false;
            return changePage(currentPage - 1, "previous");
          },
          goToNextPage: () => {
            const currentOptions = options();
            const currentPage = clampPaginationPage(page.get(), currentOptions.totalPages);
            if (currentPage >= currentOptions.totalPages) return false;
            return changePage(currentPage + 1, "next");
          },
        };
      },
      slots: { root: paginationRootSlot },
    }))();

const DEFAULT_TABLE_PAGINATION_VALUE: TablePaginationValue = { page: 1, pageSize: 10 };

/** @internal */
export interface TablePaginationValue {
  page: number;
  pageSize: number;
}

/** @internal */
export type TablePaginationChangeReason =
  | "previous"
  | "next"
  | "page-range"
  | "page-size"
  | "constraint";

/** @internal */
export interface TablePaginationChangeDetails {
  reason: TablePaginationChangeReason;
  previousValue: TablePaginationValue;
}

/** @internal */
export interface TablePaginationPrimitiveOptions {
  value?: TablePaginationValue;
  defaultValue?: TablePaginationValue;
  onValueChange?: (value: TablePaginationValue, details: TablePaginationChangeDetails) => void;
  totalItems?: number;
  hasPreviousPage?: boolean;
  hasNextPage?: boolean;
  disabled?: boolean;
}

/** @internal */
export interface TablePaginationPrimitiveState {
  value: TablePaginationValue;
}

/** @internal */
export interface TablePaginationSlotState {
  value: TablePaginationValue;
  rawValue: TablePaginationValue;
  page: number;
  pageSize: number;
  totalPages: number | undefined;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  disabled: boolean;
}

/** @internal */
export function getTablePaginationTotalPages(totalItems: number, pageSize: number): number {
  return Math.ceil(totalItems / pageSize);
}

/** @internal */
export function clampTablePaginationPage(page: number, totalPages: number | undefined): number {
  if (totalPages === 0) return 1;
  return totalPages === undefined ? Math.max(page, 1) : Math.min(Math.max(page, 1), totalPages);
}

function resolveTablePaginationState(
  rawValue: TablePaginationValue,
  options: TablePaginationPrimitiveOptions,
): TablePaginationSlotState {
  const totalPages =
    options.totalItems === undefined
      ? undefined
      : getTablePaginationTotalPages(options.totalItems, rawValue.pageSize);

  const page = clampTablePaginationPage(rawValue.page, totalPages);
  const pageSize = rawValue.pageSize;
  const value = rawValue.page === page ? rawValue : { page, pageSize };

  const hasPreviousPage =
    options.totalItems !== undefined && totalPages !== undefined
      ? options.totalItems > 0 && page > 1
      : page > 1 && Boolean(options.hasPreviousPage);

  const hasNextPage =
    options.totalItems !== undefined && totalPages !== undefined
      ? options.totalItems > 0 && page < totalPages
      : Boolean(options.hasNextPage);

  return {
    value,
    rawValue,
    page,
    pageSize,
    totalPages,
    hasPreviousPage,
    hasNextPage,
    disabled: options.disabled ?? false,
  };
}

/** @internal */
export const tablePaginationPrimitive = /*#__PURE__*/ (() =>
  primitive<TablePaginationPrimitiveOptions>("table-pagination")
    .use(createValue("value", { fallback: DEFAULT_TABLE_PAGINATION_VALUE }))
    .define({
      api: ({ value }, { options }) => {
        const changePage = (nextPage: number, reason: "previous" | "next" | "page-range") => {
          const currentOptions = options();
          if (currentOptions.disabled) return false;
          assertSafeInteger(nextPage, "TablePagination", "page");
          const current = resolveTablePaginationState(value.get(), currentOptions);
          const constrainedPage = clampTablePaginationPage(nextPage, current.totalPages);
          if (constrainedPage === current.page) return false;

          return value.set(
            { page: constrainedPage, pageSize: current.pageSize },
            { reason, previousValue: current.value },
          );
        };

        return {
          /** Programmatic path used by constraint effects. */
          setValue: value.set,
          goToPage: (nextPage: number) => changePage(nextPage, "page-range"),
          setPageSize: (nextPageSize: number) => {
            const currentOptions = options();
            if (currentOptions.disabled) return false;
            assertPositiveInteger(nextPageSize, "TablePagination", "pageSize");
            const current = resolveTablePaginationState(value.get(), currentOptions);
            if (nextPageSize === current.pageSize) return false;

            return value.set(
              { page: 1, pageSize: nextPageSize },
              { reason: "page-size", previousValue: current.value },
            );
          },
          goToPreviousPage: () => {
            const current = resolveTablePaginationState(value.get(), options());
            if (!current.hasPreviousPage) return false;
            return changePage(current.page - 1, "previous");
          },
          goToNextPage: () => {
            const current = resolveTablePaginationState(value.get(), options());
            if (!current.hasNextPage) return false;
            return changePage(current.page + 1, "next");
          },
        };
      },
      slots: { root: (state, options) => resolveTablePaginationState(state.value, options) },
    }))();
