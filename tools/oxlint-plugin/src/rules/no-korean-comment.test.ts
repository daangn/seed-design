import { describe, expect, it } from "bun:test";
import { lintFixture } from "../lint-fixture.ts";

describe("seed/no-korean-comment", () => {
  it("reports only comments containing Korean text", () => {
    const { files, diagnostics } = lintFixture("no-korean-comment");

    expect(files).toBe(2);
    expect(diagnostics.map((line) => line.split("\n")[0])).toEqual([
      "invalid.ts:1 // 한국어 한 줄 주석",
      "invalid.ts:4  포함됨 */",
    ]);
  });
});
