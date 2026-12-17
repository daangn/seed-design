import { describe, expect, test } from "bun:test";
import {
  clampPaginationPage,
  clampTablePaginationPage,
  createPaginationItems,
  getTablePaginationTotalPages,
} from "./pagination";

describe("clampPaginationPage", () => {
  test("returns 1 when totalPages is 0", () => {
    expect(clampPaginationPage(5, 0)).toBe(1);
    expect(clampPaginationPage(0, 0)).toBe(1);
  });

  test("clamps page within [1, totalPages]", () => {
    expect(clampPaginationPage(0, 5)).toBe(1);
    expect(clampPaginationPage(3, 5)).toBe(3);
    expect(clampPaginationPage(9, 5)).toBe(5);
  });
});

describe("createPaginationItems", () => {
  test("lists every page when totalPages fits", () => {
    expect(createPaginationItems(1, 5, 7)).toEqual([
      { type: "page", page: 1 },
      { type: "page", page: 2 },
      { type: "page", page: 3 },
      { type: "page", page: 4 },
      { type: "page", page: 5 },
    ]);
  });

  test("uses compact 5-slot layout when visibleItemCount is 7", () => {
    expect(createPaginationItems(2, 10, 7)).toEqual([
      { type: "page", page: 1 },
      { type: "page", page: 2 },
      { type: "page", page: 3 },
      { type: "page", page: 4 },
      { type: "ellipsis", side: "end" },
    ]);

    expect(createPaginationItems(5, 10, 7)).toEqual([
      { type: "ellipsis", side: "start" },
      { type: "page", page: 4 },
      { type: "page", page: 5 },
      { type: "page", page: 6 },
      { type: "ellipsis", side: "end" },
    ]);

    expect(createPaginationItems(9, 10, 7)).toEqual([
      { type: "ellipsis", side: "start" },
      { type: "page", page: 7 },
      { type: "page", page: 8 },
      { type: "page", page: 9 },
      { type: "page", page: 10 },
    ]);
  });

  test("uses standard 7-slot layout when visibleItemCount is 9", () => {
    expect(createPaginationItems(3, 12, 9)).toEqual([
      { type: "page", page: 1 },
      { type: "page", page: 2 },
      { type: "page", page: 3 },
      { type: "page", page: 4 },
      { type: "page", page: 5 },
      { type: "ellipsis", side: "end" },
      { type: "page", page: 12 },
    ]);

    expect(createPaginationItems(6, 12, 9)).toEqual([
      { type: "page", page: 1 },
      { type: "ellipsis", side: "start" },
      { type: "page", page: 5 },
      { type: "page", page: 6 },
      { type: "page", page: 7 },
      { type: "ellipsis", side: "end" },
      { type: "page", page: 12 },
    ]);

    expect(createPaginationItems(10, 12, 9)).toEqual([
      { type: "page", page: 1 },
      { type: "ellipsis", side: "start" },
      { type: "page", page: 8 },
      { type: "page", page: 9 },
      { type: "page", page: 10 },
      { type: "page", page: 11 },
      { type: "page", page: 12 },
    ]);
  });
});

describe("table pagination helpers", () => {
  test("computes total pages with Math.ceil", () => {
    expect(getTablePaginationTotalPages(0, 10)).toBe(0);
    expect(getTablePaginationTotalPages(1, 10)).toBe(1);
    expect(getTablePaginationTotalPages(25, 10)).toBe(3);
  });

  test("clamps page with optional totalPages", () => {
    expect(clampTablePaginationPage(0, undefined)).toBe(1);
    expect(clampTablePaginationPage(4, undefined)).toBe(4);
    expect(clampTablePaginationPage(4, 0)).toBe(1);
    expect(clampTablePaginationPage(4, 3)).toBe(3);
  });
});
