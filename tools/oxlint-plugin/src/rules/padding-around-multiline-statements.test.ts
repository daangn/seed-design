import { describe, expect, it } from "bun:test";
import { lintFixture } from "../lint-fixture.ts";

describe("seed/padding-around-multiline-statements", () => {
  it("reports missing blank lines around multiline statements", () => {
    const { files, diagnostics } = lintFixture("padding-around-multiline-statements");

    expect(files).toBe(2);
    expect(diagnostics).toEqual([
      "invalid.ts:3 if (flag) {\n    return a;\n  }",
      "invalid.ts:6 const b = 2;",
      "invalid.ts:16 const b = a.value;",
    ]);
  });
});
