import { describe, expect, it } from "bun:test";
import { lintFixture } from "../lint-fixture.ts";

describe("seed/no-unsupported-lynx-runtime-api", () => {
  it("reports only the invalid fixtures", () => {
    const { files, diagnostics } = lintFixture("no-unsupported-lynx-runtime-api");

    expect(files).toBe(2);
    expect(diagnostics).toEqual([
      "invalid.ts:3 at",
      "invalid.ts:4 toSorted",
      "invalid.ts:5 findLast",
      "invalid.ts:6 Object.hasOwn",
      "invalid.ts:7 URL",
      "invalid.ts:8 URLSearchParams",
      "invalid.ts:9 URLSearchParams",
      "invalid.ts:10 Intl.DateTimeFormat",
      'invalid.ts:11 { style: "currency", currency: "KRW" }',
    ]);
  });
});
