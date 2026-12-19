import { describe, expect, it } from "bun:test";
import { createSlotId, isSlotElementConnected, resolveSlotAriaIds } from "./slot-presence";

describe("slot-presence", () => {
  it("builds slot ids and resolves conditional labelledby/describedby combinations", () => {
    const labelId = createSlotId("field-1", "label");
    const descriptionId = createSlotId("field-1", "description");
    const errorMessageId = createSlotId("field-1", "error");

    expect(labelId).toBe("field-1:label");

    expect(
      resolveSlotAriaIds({
        labelId,
        isLabelRendered: true,
        descriptionId,
        isDescriptionRendered: true,
        errorMessageId,
        isErrorMessageRendered: false,
        externalDescribedBy: "ext-desc",
      }),
    ).toEqual({
      labelledBy: "field-1:label",
      describedBy: "field-1:description ext-desc",
    });

    expect(
      resolveSlotAriaIds({
        labelId,
        isLabelRendered: false,
        descriptionId,
        isDescriptionRendered: false,
      }),
    ).toEqual({
      labelledBy: undefined,
      describedBy: undefined,
    });
  });

  it("checks whether a slot element is connected to the document", () => {
    const el = document.createElement("div");
    expect(isSlotElementConnected(null)).toBe(false);
    expect(isSlotElementConnected(el)).toBe(false);

    document.body.appendChild(el);
    expect(isSlotElementConnected(el)).toBe(true);
    el.remove();
    expect(isSlotElementConnected(el)).toBe(false);
  });
});
