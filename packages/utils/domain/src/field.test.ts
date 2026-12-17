import { describe, expect, test } from "bun:test";
import { inheritField, type FieldStateInput } from "./field";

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
