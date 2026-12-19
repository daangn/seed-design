import { describe, expect, it, mock } from "bun:test";
import {
  getCollapsibleSizeVars,
  measureCollapsibleContent,
  observeCollapsibleSize,
} from "./collapsible-size";

describe("collapsible-size", () => {
  it("measures scroll dimensions and projects CSS variables", () => {
    const node = document.createElement("div");
    Object.defineProperty(node, "scrollWidth", { value: 240 });
    Object.defineProperty(node, "scrollHeight", { value: 120 });

    const size = measureCollapsibleContent(node);
    expect(size).toEqual({ width: 240, height: 120 });
    expect(measureCollapsibleContent(null)).toEqual({ width: 0, height: 0 });

    expect(getCollapsibleSizeVars(size, true)).toEqual({
      "--seed-collapsible-content-height": "120px",
      "--seed-collapsible-content-width": "240px",
    });

    expect(getCollapsibleSizeVars(size, false)).toEqual({
      "--seed-collapsible-content-height": undefined,
      "--seed-collapsible-content-width": undefined,
    });

    const onMeasure = mock();
    const cleanup = observeCollapsibleSize(node, onMeasure);
    expect(onMeasure).toHaveBeenCalledWith({ width: 240, height: 120 });
    cleanup();
  });
});
