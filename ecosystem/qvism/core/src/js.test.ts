import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { generateSharedJs, generateSlotRecipeJs } from "./js";

const dir = mkdtempSync(join(tmpdir(), "qvism-js-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

async function loadTabs() {
  writeFileSync(join(dir, "shared.mjs"), generateSharedJs());
  writeFileSync(
    join(dir, "tabs.mjs"),
    generateSlotRecipeJs(
      {
        name: "tabs",
        slots: ["root", "label"],
        base: {},
        variants: {
          size: { small: {}, medium: {} },
          selected: { true: {}, false: {} },
          disabled: { true: {}, false: {} },
        },
        compoundVariants: [{ selected: true, disabled: true, css: {} }],
        defaultVariants: { size: "small" },
      },
      { prefix: "seed", importCss: false },
    ),
  );
  return (await import(join(dir, "tabs.mjs"))).tabs;
}

test("a repeated call returns the same frozen result", async () => {
  const tabs = await loadTabs();
  const first = tabs({ size: "medium", selected: true });

  expect(tabs({ size: "medium", selected: true })).toBe(first);
  expect(Object.isFrozen(first)).toBe(true);
});

test("prop order still decides class order after the first call is cached", async () => {
  const tabs = await loadTabs();
  tabs({ selected: true, disabled: true });

  expect(tabs({ disabled: true, selected: true }).root).toBe(
    "seed-tabs__root seed-tabs__root--size_small seed-tabs__root--disabled_true seed-tabs__root--selected_true seed-tabs__root--selected_true-disabled_true",
  );
});

test("reordering the exported variant map does not return another value's classes", async () => {
  const tabs = await loadTabs();
  const { tabsVariantMap } = await import(join(dir, "tabs.mjs"));
  tabs({ size: "small" });
  tabsVariantMap.size.reverse();

  expect(tabs({ size: "medium" }).root).toContain("seed-tabs__root--size_medium");
});

test("rejects variant values that would collide in the cache key", () => {
  expect(() =>
    generateSlotRecipeJs({
      name: "tabs",
      slots: ["root"],
      base: {},
      variants: { mode: { a: {}, "a;selected:true": {} }, selected: { true: {}, false: {} } },
      defaultVariants: {},
    }),
  ).toThrow('"a;selected:true" must not contain');
});

test("values outside the variant map are computed, not cached", async () => {
  const tabs = await loadTabs();
  const first = tabs({ size: "large", selected: "true" });

  expect(first.root).toBe(
    "seed-tabs__root seed-tabs__root--size_large seed-tabs__root--selected_true",
  );
  expect(tabs({ size: "large", selected: "true" })).not.toBe(first);
});
