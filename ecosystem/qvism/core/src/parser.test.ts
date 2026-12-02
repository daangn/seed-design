import { expect, test } from "bun:test";

import parseCssJs from "./parser";

test("parseCssJs extracts !important with surrounding whitespace and case variations", () => {
  const root = parseCssJs({
    ".sample": {
      color: "red !important",
      backgroundColor: "blue!important",
      borderColor: "green   !IMPORTANT  ",
      margin: "0   ",
      content: '"!important keep"',
    },
  });

  expect(root.toString()).toBe(
    [
      ".sample {",
      "    color: red !important;",
      "    background-color: blue !important;",
      "    border-color: green !important;",
      "    margin: 0   ;",
      '    content: "!important keep"',
      "}",
    ].join("\n"),
  );
});
