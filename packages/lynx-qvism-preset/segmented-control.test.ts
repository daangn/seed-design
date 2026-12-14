import { describe, expect, it } from "bun:test";

import segmentedControl from "./src/recipes/segmented-control";

describe("Lynx segmented control recipe", () => {
  it("uses intrinsic root width without forcing labels onto one line", () => {
    expect(segmentedControl.base.root).toMatchObject({
      display: "grid",
      gridAutoFlow: "column",
      gridAutoColumns: "minmax(0, 1fr)",
      width: "max-content",
      maxWidth: "100%",
    });
    expect(segmentedControl.base.label).toMatchObject({ textAlign: "center" });
    expect(segmentedControl.base.label).not.toHaveProperty("whiteSpace");
  });

  it("carries the minimum width on an empty child so the item's content centers in the shrunk track", () => {
    expect(segmentedControl.base.root).not.toHaveProperty("minWidth");
    expect(segmentedControl.base.item).toMatchObject({ flexDirection: "column", minWidth: 0 });
    expect(segmentedControl.base.item).not.toHaveProperty("maxWidth");
    expect(segmentedControl.base.itemMinWidth).toMatchObject({
      width: "var(--segment-min-width)",
      maxWidth: "100%",
      height: 0,
    });
    expect(segmentedControl.base.indicator).not.toHaveProperty("minWidth");
    expect(segmentedControl.base.indicator).toMatchObject({
      transform: "translateX(calc(var(--segment-index, 0) * 100%))",
    });
  });
});
