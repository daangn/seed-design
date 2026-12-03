import { describe, expect, it } from "bun:test";
import { lintFixture } from "../lint-fixture.ts";

describe("seed/require-thread-directive", () => {
  it("reports only the invalid fixtures", () => {
    const { files, diagnostics } = lintFixture("require-thread-directive");

    expect(files).toBe(2);
    // handleTap은 bindtap(background)과 main-thread:bindtouchmove(이름·지시어) 양쪽에서 걸린다.
    expect(diagnostics).toEqual([
      'invalid.tsx:3 function handleTap() {\n  console.log("tap");\n}',
      'invalid.tsx:3 function handleTap() {\n  console.log("tap");\n}',
      'invalid.tsx:7 () => {\n  console.log("scroll");\n}',
      'invalid.tsx:12 () => {\n    console.log("long press");\n  }',
      'invalid.tsx:16 () => {\n    console.log("keyboard");\n  }',
      'invalid.tsx:24 () => {\n        console.log("capture");\n      }',
      "invalid.tsx:28 handleTap",
    ]);
  });
});
