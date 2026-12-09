import { describe, expect, test } from "bun:test";
import { resolveFieldSlots } from "./fieldSlots";

const ABSENT: unknown[] = [undefined, null, false, ""];
const PRESENT: unknown[] = ["text", 0, true, { type: "span" }];

describe("resolveFieldSlots", () => {
  test("renders nothing when every slot is absent", () => {
    expect(resolveFieldSlots({})).toEqual({
      header: false,
      description: "none",
      errorMessage: false,
      characterCount: false,
      footer: false,
    });
  });

  describe("header", () => {
    test.each(ABSENT)("treats %p as absent", (value) => {
      expect(resolveFieldSlots({ label: value, indicator: value }).header).toBe(false);
    });

    test.each(PRESENT)("renders for label %p", (value) => {
      expect(resolveFieldSlots({ label: value }).header).toBe(true);
    });

    test("renders for an indicator without a label", () => {
      expect(resolveFieldSlots({ indicator: "선택" }).header).toBe(true);
    });
  });

  describe("errorMessage", () => {
    test("renders only when invalid and present", () => {
      expect(resolveFieldSlots({ errorMessage: "오류", invalid: true }).errorMessage).toBe(true);
      expect(resolveFieldSlots({ errorMessage: "오류", invalid: false }).errorMessage).toBe(false);
      expect(resolveFieldSlots({ errorMessage: "오류" }).errorMessage).toBe(false);
    });

    test.each(ABSENT)("ignores an absent message %p even when invalid", (value) => {
      expect(resolveFieldSlots({ errorMessage: value, invalid: true }).errorMessage).toBe(false);
    });
  });

  describe("description", () => {
    test("is visible without an error", () => {
      expect(resolveFieldSlots({ description: "설명" }).description).toBe("visible");
      expect(resolveFieldSlots({ description: "설명", invalid: true }).description).toBe("visible");

      const withoutInvalid = resolveFieldSlots({ description: "설명", errorMessage: "오류" });
      expect(withoutInvalid.description).toBe("visible");
    });

    test("is assistive while an error message is shown", () => {
      expect(
        resolveFieldSlots({ description: "설명", errorMessage: "오류", invalid: true }).description,
      ).toBe("assistive");
    });

    test.each(ABSENT)("is none for %p", (value) => {
      expect(
        resolveFieldSlots({ description: value, errorMessage: "오류", invalid: true }).description,
      ).toBe("none");
    });
  });

  describe("footer", () => {
    test("renders for a visible or assistive description", () => {
      expect(resolveFieldSlots({ description: "설명" }).footer).toBe(true);

      const withError = resolveFieldSlots({
        description: "설명",
        errorMessage: "오류",
        invalid: true,
      });

      expect(withError.footer).toBe(true);
    });

    test("renders for an error message alone", () => {
      expect(resolveFieldSlots({ errorMessage: "오류", invalid: true }).footer).toBe(true);
    });

    test("renders for a character count alone", () => {
      const slots = resolveFieldSlots({ characterCount: true });
      expect(slots.characterCount).toBe(true);
      expect(slots.footer).toBe(true);
    });

    test("stays hidden for an error message that is not invalid", () => {
      expect(resolveFieldSlots({ errorMessage: "오류" }).footer).toBe(false);
    });
  });
});
