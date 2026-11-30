import { describe, expect, it } from "bun:test";
import YAML from "yaml";
import * as factory from "../factory";
import type * as Document from "./types";
import { parseValue } from "./value";

describe("parseValue", () => {
  it("should parse a 24bit hex color value", () => {
    const colorValue: Document.Color = "#ff0000";
    const result = parseValue(colorValue);
    expect(result).toEqual(factory.createColorHexLit("#ff0000"));
  });

  it("should parse a 24+8bit hex color value", () => {
    const colorValue: Document.Color = "#ff0000ff";
    const result = parseValue(colorValue);
    expect(result).toEqual(factory.createColorHexLit("#ff0000ff"));
  });

  it("should parse a dimension value", () => {
    const dimensionValue: Document.Dimension = "10px";
    const result = parseValue(dimensionValue);
    expect(result).toEqual(factory.createDimensionLit(10, "px"));
  });

  it("should parse a number value", () => {
    const numberValue: Document.Number = 42;
    const result = parseValue(numberValue);
    expect(result).toEqual(factory.createNumberLit(42));
  });

  it("should parse a duration value", () => {
    const durationValue: Document.Duration = "300ms";
    const result = parseValue(durationValue);
    expect(result).toEqual(factory.createDurationLit(300, "ms"));
  });

  it("should parse a cubicBezier value", () => {
    const cubicBezierValue: Document.CubicBezier = {
      type: "cubicBezier",
      value: [0.25, 0.1, 0.25, 1.0],
    };
    const result = parseValue(cubicBezierValue);
    expect(result).toEqual(factory.createCubicBezierLit([0.25, 0.1, 0.25, 1.0]));
  });

  it("should parse a shadow value", () => {
    const shadowValue: Document.Shadow = {
      type: "shadow",
      value: [
        {
          color: "#000000",
          offsetX: "5px",
          offsetY: "5px",
          blur: "10px",
          spread: "0px",
        },
      ],
    };
    const result = parseValue(shadowValue);
    expect(result).toEqual(
      factory.createShadowLit([
        factory.createShadowLayerLit(
          factory.createColorHexLit("#000000"),
          factory.createDimensionLit(5, "px"),
          factory.createDimensionLit(5, "px"),
          factory.createDimensionLit(10, "px"),
          factory.createDimensionLit(0, "px"),
        ),
      ]),
    );
  });

  it("should parse a gradient value", () => {
    const gradientValue: Document.Gradient = {
      type: "gradient",
      value: [
        { color: "#ff0000", position: 0 },
        { color: "#00ff00", position: 1 },
      ],
    };
    const result = parseValue(gradientValue);
    expect(result).toEqual(
      factory.createGradientLit([
        factory.createGradientStopLit(
          factory.createColorHexLit("#ff0000"),
          factory.createNumberLit(0),
        ),
        factory.createGradientStopLit(
          factory.createColorHexLit("#00ff00"),
          factory.createNumberLit(1),
        ),
      ]),
    );
  });

  it("should parse a haptic primitive value", () => {
    const hapticValue: Document.Haptic = {
      type: "haptic",
      value: { sharpness: 0.9, intensity: 0.3 },
    };
    const result = parseValue(hapticValue);
    expect(result).toEqual(factory.createHapticLit({ sharpness: 0.9, intensity: 0.3 }));
  });

  it("should parse a haptic primitive value on the bounds of [0, 1]", () => {
    const hapticValue: Document.Haptic = { type: "haptic", value: { sharpness: 0, intensity: 1 } };
    const result = parseValue(hapticValue);
    expect(result).toEqual(factory.createHapticLit({ sharpness: 0, intensity: 1 }));
  });

  it("should parse a haptic system preset value", () => {
    const hapticValue: Document.Haptic = { type: "haptic", value: { system: "selection" } };
    const result = parseValue(hapticValue);
    expect(result).toEqual(factory.createHapticLit({ system: "selection" }));
  });

  it.each([
    ["sharpness above 1", "{ sharpness: 1.1, intensity: 0.5 }"],
    ["intensity below 0", "{ sharpness: 0.5, intensity: -0.1 }"],
    ["a non-number field", '{ sharpness: "0.5", intensity: 0.5 }'],
    ["a missing field", "{ sharpness: 0.5 }"],
    ["an extra field", "{ sharpness: 0.5, intensity: 0.5, duration: 100 }"],
    ["the former select name", "{ system: select }"],
    ["the removed light feedback preset", "{ system: lightFeedback }"],
    ["an unknown system preset", "{ system: warning }"],
    ["primitive and preset fields mixed", "{ sharpness: 0.5, intensity: 0.5, system: success }"],
    ["a bare preset name", "success"],
  ])("should reject a haptic value with %s", (_, value) => {
    expect(() => parseValue(YAML.parse(`{ type: haptic, value: ${value} }`))).toThrow();
  });
});
