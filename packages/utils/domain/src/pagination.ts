/** @internal */
export type PaginationVisibleItemCount = 7 | 9;

/** @internal */
export type PaginationItem =
  | { type: "page"; page: number }
  | { type: "ellipsis"; side: "start" | "end" };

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

/** @internal */
export function getTablePaginationTotalPages(totalItems: number, pageSize: number): number {
  return Math.ceil(totalItems / pageSize);
}

/** @internal */
export function clampTablePaginationPage(page: number, totalPages: number | undefined): number {
  if (totalPages === 0) return 1;
  return totalPages === undefined ? Math.max(page, 1) : Math.min(Math.max(page, 1), totalPages);
}
