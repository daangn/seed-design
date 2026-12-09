import { describe, expect, it, mock } from "bun:test";
import { paginationPrimitive, tablePaginationPrimitive } from "./pagination";

describe("paginationPrimitive", () => {
  it("navigates between pages with reason and previousPage", () => {
    const onPageChange = mock(() => {});

    const instance = paginationPrimitive.create({
      totalPages: 5,
      defaultPage: 2,
      onPageChange,
    });

    instance.api.goToNextPage();
    expect(instance.get().page).toBe(3);
    expect(onPageChange).toHaveBeenLastCalledWith(3, { reason: "next", previousPage: 2 });

    instance.api.goToPreviousPage();
    expect(instance.get().page).toBe(2);
    expect(onPageChange).toHaveBeenLastCalledWith(2, { reason: "previous", previousPage: 3 });

    instance.api.goToPage(5);
    expect(instance.get().page).toBe(5);
    expect(onPageChange).toHaveBeenLastCalledWith(5, { reason: "page-item", previousPage: 2 });
  });

  it("clamps on read in root slot and supports constraint setPage", () => {
    const onPageChange = mock(() => {});

    const instance = paginationPrimitive.create({
      totalPages: 5,
      defaultPage: 5,
      onPageChange,
    });

    instance.setOptions({ totalPages: 3, defaultPage: 5, onPageChange });
    const slot = paginationPrimitive.definition.slots.root(instance.get(), instance.options());
    expect(slot.rawPage).toBe(5);
    expect(slot.page).toBe(3);

    instance.api.setPage(slot.page, { reason: "constraint", previousPage: slot.rawPage });
    expect(instance.get().page).toBe(3);
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange).toHaveBeenLastCalledWith(3, { reason: "constraint", previousPage: 5 });
  });

  it("blocks user navigation while disabled", () => {
    const onPageChange = mock(() => {});

    const instance = paginationPrimitive.create({
      totalPages: 5,
      defaultPage: 2,
      disabled: true,
      onPageChange,
    });

    expect(instance.api.goToNextPage()).toBe(false);
    expect(instance.api.goToPreviousPage()).toBe(false);
    expect(instance.api.goToPage(4)).toBe(false);
    expect(onPageChange).not.toHaveBeenCalled();
  });
});

describe("tablePaginationPrimitive", () => {
  it("updates page and resets page to 1 when pageSize changes", () => {
    const onValueChange = mock(() => {});

    const instance = tablePaginationPrimitive.create({
      totalItems: 100,
      defaultValue: { page: 2, pageSize: 10 },
      onValueChange,
    });

    instance.api.goToNextPage();
    expect(instance.get().value).toEqual({ page: 3, pageSize: 10 });

    expect(onValueChange).toHaveBeenLastCalledWith(
      { page: 3, pageSize: 10 },
      { reason: "next", previousValue: { page: 2, pageSize: 10 } },
    );

    instance.api.setPageSize(25);
    expect(instance.get().value).toEqual({ page: 1, pageSize: 25 });

    expect(onValueChange).toHaveBeenLastCalledWith(
      { page: 1, pageSize: 25 },
      { reason: "page-size", previousValue: { page: 3, pageSize: 10 } },
    );
  });

  it("clamps on read when totalItems shrinks", () => {
    const onValueChange = mock(() => {});

    const instance = tablePaginationPrimitive.create({
      totalItems: 100,
      defaultValue: { page: 8, pageSize: 10 },
      onValueChange,
    });

    instance.setOptions({ totalItems: 25, defaultValue: { page: 8, pageSize: 10 }, onValueChange });

    const slot = tablePaginationPrimitive.definition.slots.root(instance.get(), instance.options());

    expect(slot.rawValue).toEqual({ page: 8, pageSize: 10 });
    expect(slot.value).toEqual({ page: 3, pageSize: 10 });
    expect(slot.totalPages).toBe(3);

    instance.api.setValue(slot.value, { reason: "constraint", previousValue: slot.rawValue });
    expect(instance.get().value).toEqual({ page: 3, pageSize: 10 });

    expect(onValueChange).toHaveBeenCalledWith(
      { page: 3, pageSize: 10 },
      { reason: "constraint", previousValue: { page: 8, pageSize: 10 } },
    );
  });
});
