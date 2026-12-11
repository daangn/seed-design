import { describe, expect, it } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";

const sourceFiles = readdirSync(import.meta.dir, { recursive: true, encoding: "utf8" }).filter(
  (file) => file.endsWith(".ts") && !file.endsWith(".test.ts"),
);

describe("module-level primitives", () => {
  it("wraps every module-level primitive chain in a pure-annotated IIFE", () => {
    const unwrapped = sourceFiles.flatMap((file) =>
      [
        ...readFileSync(`${import.meta.dir}/${file}`, "utf8").matchAll(
          /^(?:export )?const (\w+) = (.*)$/gm,
        ),
      ]
        .filter(
          ([, , init]) =>
            /^(?:\/\*#__PURE__\*\/ )?(?:primitive[<(]|\(\(\) =>)/.test(init) &&
            !init.startsWith("/*#__PURE__*/ (() =>"),
        )
        .map(([, name]) => `${file}: ${name}`),
    );

    expect(unwrapped).toEqual([]);
  });
});
