import { describe, expect, it } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";

const sourceFiles = readdirSync(import.meta.dir, { recursive: true, encoding: "utf8" }).filter(
  (file) => file.endsWith(".ts") && !file.endsWith(".test.ts"),
);

function findUnwrappedPrimitives(source: string) {
  return [...source.matchAll(/^(?:export )?const (\w+) = (.*)$/gm)]
    .filter(
      ([, , init]) =>
        /^(?:\/\*#__PURE__\*\/ )?(?:primitive[<(]|\(\(\) =>)/.test(init) &&
        !init.startsWith("/*#__PURE__*/ (() =>"),
    )
    .map(([, name]) => name);
}

function findUnannotatedConstructions(source: string) {
  return [...source.matchAll(/^(?:export )?(?:const|let) (\w+)(?:: [^=]+)? = new /gm)].map(
    ([, name]) => name,
  );
}

describe("module-level primitives", () => {
  it("wraps every module-level primitive chain in a pure-annotated IIFE", () => {
    const unwrapped = sourceFiles.flatMap((file) =>
      findUnwrappedPrimitives(readFileSync(`${import.meta.dir}/${file}`, "utf8")).map(
        (name) => `${file}: ${name}`,
      ),
    );

    expect(unwrapped).toEqual([]);
  });

  it("flags a chain without the IIFE and an IIFE without the annotation", () => {
    const source = [
      'export const wrapped = /*#__PURE__*/ (() =>\n  primitive("a").define({}))();',
      'export const bare = primitive<Options>("b").define({});',
      'export const annotatedChain = /*#__PURE__*/ primitive("c").define({});',
      'export const unannotated = (() =>\n  primitive("d").define({}))();',
    ].join("\n");

    expect(findUnwrappedPrimitives(source)).toEqual(["bare", "annotatedChain", "unannotated"]);
  });
});

describe("module-level constructions", () => {
  it("annotates every module-level `new` expression as pure", () => {
    const unannotated = sourceFiles.flatMap((file) =>
      findUnannotatedConstructions(readFileSync(`${import.meta.dir}/${file}`, "utf8")).map(
        (name) => `${file}: ${name}`,
      ),
    );

    expect(unannotated).toEqual([]);
  });

  it("flags `new` without the annotation", () => {
    const source = [
      "const annotated = /*#__PURE__*/ new WeakMap<object, number>();",
      "const bare = new WeakMap<object, number>();",
      "export const typed: Map<string, number> = new Map();",
      "function f() {\n  const local = new Set();\n}",
    ].join("\n");

    expect(findUnannotatedConstructions(source)).toEqual(["bare", "typed"]);
  });
});
