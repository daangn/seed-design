import { describe, expect, test } from "bun:test";
import { inheritField, resolveFieldSlots, type FieldStateInput } from "./field";

type FieldKey = keyof FieldStateInput;
type FieldState = boolean | undefined | "absent";
type TableRow = readonly [control: boolean | undefined, field: FieldState, expected: boolean];

const OR_TABLE: ReadonlyArray<TableRow> = [
  [true, true, true],
  [true, false, true],
  [true, undefined, true],
  [true, "absent", true],
  [false, true, true],
  [false, false, false],
  [false, undefined, false],
  [false, "absent", false],
  [undefined, true, true],
  [undefined, false, false],
  [undefined, undefined, false],
  [undefined, "absent", false],
];

const NULLISH_TABLE: ReadonlyArray<TableRow> = [
  [true, true, true],
  [true, false, true],
  [true, undefined, true],
  [true, "absent", true],
  [false, true, false],
  [false, false, false],
  [false, undefined, false],
  [false, "absent", false],
  [undefined, true, true],
  [undefined, false, false],
  [undefined, undefined, false],
  [undefined, "absent", false],
];

function toFieldInput(key: FieldKey, state: FieldState): FieldStateInput | undefined {
  if (state === "absent") return undefined;

  return { [key]: state };
}

describe("inheritField", () => {
  const orCases = (["disabled", "readOnly"] as const).flatMap((key) =>
    OR_TABLE.map(([control, field, expected]) => [key, control, field, expected] as const),
  );

  test.each(orCases)("%s: control=%p, field=%p -> %p", (key, control, field, expected) => {
    const result = inheritField(toFieldInput(key, field), { [key]: control });
    expect(result[key]).toBe(expected);
  });

  const nullishCases = (["invalid", "required"] as const).flatMap((key) =>
    NULLISH_TABLE.map(([control, field, expected]) => [key, control, field, expected] as const),
  );

  test.each(nullishCases)("%s: control=%p, field=%p -> %p", (key, control, field, expected) => {
    const result = inheritField(toFieldInput(key, field), { [key]: control });
    expect(result[key]).toBe(expected);
  });

  test("treats null field the same as absent field", () => {
    expect(inheritField(null, {})).toEqual({
      disabled: false,
      readOnly: false,
      invalid: false,
      required: false,
    });

    expect(
      inheritField(null, {
        disabled: true,
        readOnly: false,
        invalid: true,
        required: false,
      }),
    ).toEqual({
      disabled: true,
      readOnly: false,
      invalid: true,
      required: false,
    });
  });

  test("resolves all four fields independently in a single call", () => {
    expect(
      inheritField(
        { disabled: true, readOnly: false, invalid: true, required: true },
        { disabled: false, readOnly: true, invalid: false, required: undefined },
      ),
    ).toEqual({
      disabled: true,
      readOnly: true,
      invalid: false,
      required: true,
    });
  });
});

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
      expect(resolveFieldSlots({ indicator: "Optional" }).header).toBe(true);
    });
  });

  describe("errorMessage", () => {
    test("renders only when invalid and present", () => {
      expect(resolveFieldSlots({ errorMessage: "Error", invalid: true }).errorMessage).toBe(true);
      expect(resolveFieldSlots({ errorMessage: "Error", invalid: false }).errorMessage).toBe(false);
      expect(resolveFieldSlots({ errorMessage: "Error" }).errorMessage).toBe(false);
    });

    test.each(ABSENT)("ignores an absent message %p even when invalid", (value) => {
      expect(resolveFieldSlots({ errorMessage: value, invalid: true }).errorMessage).toBe(false);
    });
  });

  describe("description", () => {
    test("is visible without an error", () => {
      expect(resolveFieldSlots({ description: "Help" }).description).toBe("visible");
      expect(resolveFieldSlots({ description: "Help", invalid: true }).description).toBe("visible");

      const withoutInvalid = resolveFieldSlots({ description: "Help", errorMessage: "Error" });
      expect(withoutInvalid.description).toBe("visible");
    });

    test("is assistive while an error message is shown", () => {
      expect(
        resolveFieldSlots({ description: "Help", errorMessage: "Error", invalid: true })
          .description,
      ).toBe("assistive");
    });

    test.each(ABSENT)("is none for %p", (value) => {
      expect(
        resolveFieldSlots({ description: value, errorMessage: "Error", invalid: true }).description,
      ).toBe("none");
    });
  });

  describe("footer", () => {
    test("renders for a visible or assistive description", () => {
      expect(resolveFieldSlots({ description: "Help" }).footer).toBe(true);

      const withError = resolveFieldSlots({
        description: "Help",
        errorMessage: "Error",
        invalid: true,
      });

      expect(withError.footer).toBe(true);
    });

    test("renders for an error message alone", () => {
      expect(resolveFieldSlots({ errorMessage: "Error", invalid: true }).footer).toBe(true);
    });

    test("renders for a character count alone", () => {
      const slots = resolveFieldSlots({ characterCount: true });
      expect(slots.characterCount).toBe(true);
      expect(slots.footer).toBe(true);
    });

    test("stays hidden for an error message that is not invalid", () => {
      expect(resolveFieldSlots({ errorMessage: "Error" }).footer).toBe(false);
    });
  });
});
