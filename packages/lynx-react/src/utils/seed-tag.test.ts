import { afterEach, describe, expect, it } from "@rstest/core";

import { seedTag, seedTagProps } from "./seed-tag";

const spec = {
  name: "ActionButton",
  axes: ["variant", "size", "layout"],
  defaults: { variant: "brandSolid", size: "medium", layout: "withText" },
};

describe("seedTag", () => {
  it("writes Rootage axes in spec order regardless of input order", () => {
    expect(seedTag(spec, { layout: "iconOnly", size: "small", variant: "ghost" })).toBe(
      "seed:ActionButton;variant=ghost;size=small;layout=iconOnly",
    );
  });

  it("drops states and keys outside the spec axes", () => {
    expect(seedTag(spec, { disabled: true, loading: true, pressed: true, bleed: 8 })).toBe(
      "seed:ActionButton;variant=brandSolid;size=medium;layout=withText",
    );
  });

  it("fills missing and null values from defaults and omits axes without a value", () => {
    expect(
      seedTag(
        { name: "Tablist", axes: ["layout", "size"], defaults: { size: "small" } },
        { layout: undefined, size: null },
      ),
    ).toBe("seed:Tablist;size=small");
  });

  it("writes only the name when the spec has no axes", () => {
    expect(seedTag({ name: "Float", axes: [], defaults: {} }, { placement: "top-start" })).toBe(
      "seed:Float",
    );
  });
});

describe("seedTagProps", () => {
  const global = globalThis as unknown as { SystemInfo?: { platform?: string } };
  const original = global.SystemInfo;

  afterEach(() => {
    global.SystemInfo = original;
  });

  it("uses lynx-test-tag outside iOS", () => {
    global.SystemInfo = { platform: "Android" };
    expect(seedTagProps("seed:Badge")).toEqual({ "lynx-test-tag": "seed:Badge" });
  });

  // iOS lynx-test-tag turns the node into one accessibility element labelled with the tag.
  it("uses ios-platform-accessibility-id on iOS", () => {
    global.SystemInfo = { platform: "iOS" };
    expect(seedTagProps("seed:Badge")).toEqual({ "ios-platform-accessibility-id": "seed:Badge" });
  });
});
