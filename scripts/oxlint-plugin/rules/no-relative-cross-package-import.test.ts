import { describe, expect, it } from "bun:test";
import { lintFixture } from "../lint-fixture.ts";

describe("seed/no-relative-cross-package-import", () => {
  it("reports relative imports into another workspace package and nothing else", () => {
    const { files, diagnostics } = lintFixture("no-relative-cross-package-import");

    // valid.ts 두 개와 invalid.ts를 실제로 검사했는지 함께 본다.
    expect(files).toBe(3);
    expect(diagnostics).toEqual([
      'packages/a/src/invalid.ts:1 "../../b/src/y"',
      'packages/a/src/invalid.ts:2 "../../b"',
      'packages/a/src/invalid.ts:3 "../../b/src/types"',
      'packages/a/src/invalid.ts:4 "../../b/src/z"',
      'packages/a/src/invalid.ts:5 "../../b/src/all"',
      'packages/a/src/invalid.ts:6 "../../b/src/lazy"',
      'packages/a/src/invalid.ts:7 "../../b/src/required"',
      'packages/a/src/invalid.ts:8 "../../b/src/legacy"',
    ]);
  });
});
