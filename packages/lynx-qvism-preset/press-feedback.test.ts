import { describe, expect, it } from "bun:test";

import accordion from "./src/recipes/accordion";
import actionButton from "./src/recipes/action-button";
import callout from "./src/recipes/callout";
import checkbox from "./src/recipes/checkbox";
import pageBanner from "./src/recipes/page-banner";
import radio from "./src/recipes/radio";
import segmentedControl from "./src/recipes/segmented-control";
import { selectBox } from "./src/recipes/select-box";
import { recipes } from "./src/recipes";

describe("Lynx press feedback", () => {
  it("never uses :active, which cannot follow the delayed press decision", () => {
    expect(JSON.stringify(recipes)).not.toContain(":active");
  });

  it("gates self feedback with enabled interaction variants", () => {
    expect(actionButton.compoundVariants).toContainEqual({
      variant: "brandSolid",
      pressed: true,
      css: { root: { background: expect.any(String) } },
    });
    expect(callout.compoundVariants).toContainEqual({
      tone: "neutral",
      pressed: true,
      interactive: true,
      css: { root: { backgroundColor: expect.any(String) } },
    });
  });

  it("targets content feedback from the enabled trigger", () => {
    expect(accordion.variants.pressed.true.pressedOverlay).toMatchObject({
      backgroundColor: expect.any(String),
    });
    expect(checkbox.compoundVariants).toContainEqual({
      disabled: false,
      pressed: true,
      css: { root: expect.objectContaining({ "& .seed-checkmark__root": expect.any(Object) }) },
    });
    expect(radio.variants.disabled.false).toEqual({});
  });

  it("transitions the page banner close button from its pressed variant", () => {
    expect(pageBanner.base.closeButton).toMatchObject({
      transition: expect.stringContaining("background-color"),
    });
    expect(pageBanner.variants.closeButtonPressed.true.closeButton).toMatchObject({
      backgroundColor: expect.any(String),
    });
  });

  it("gates page banner pressed backgrounds with the interactive variant", () => {
    expect(pageBanner.variants.interactive.true).not.toHaveProperty("root");
    const compounds = pageBanner.compoundVariants ?? [];
    const pressedVariants = compounds.filter((variant) => variant.pressed === true);
    expect(pressedVariants).toHaveLength(11);
    for (const pressed of pressedVariants) {
      expect(pressed.interactive).toBe(true);
      expect(Object.keys(pressed.css.root ?? {})).toEqual([
        pressed.tone === "magic" ? "backgroundImage" : "backgroundColor",
      ]);
    }
  });

  it("gates select box and segmented feedback with resolved disabled state", () => {
    expect(selectBox.variants.pressed.true.root).toMatchObject({
      backgroundColor: expect.any(String),
    });
    expect(segmentedControl.compoundVariants).toContainEqual({
      disabled: false,
      pressed: true,
      css: {
        item: {
          "& .seed-segmented-control__itemBackground--selected_false": { opacity: 1 },
          "& .seed-segmented-control__itemSelectedBackground--selected_true": { opacity: 1 },
        },
      },
    });
    expect(segmentedControl.variants.disabled.true).not.toHaveProperty("item");
  });
});
