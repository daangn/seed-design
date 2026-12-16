import { describe, expect, it } from "bun:test";
import { lintFixture } from "../lint-fixture.ts";

describe("seed/no-korean-comment", () => {
  it("reports Korean text in comments other than public JSDoc", () => {
    const { files, diagnostics } = lintFixture("no-korean-comment");

    expect(files).toBe(2);
    expect(diagnostics.map((line) => line.split("\n")[0])).toEqual([
      "invalid.ts:1 // 한국어 한 줄 주석",
      "invalid.ts:4 /* 블록 주석에 한글이 포함됨 */",
      "invalid.ts:7 /** 내보내지 않은 선언의 JSDoc */",
      "invalid.ts:10 /**",
    ]);
  });
});
