import { describe, expect, it } from "bun:test";
import {
  ariaAttr,
  dataAttr,
  getCheckableStateAttrs,
  getDisclosureStateAttrs,
  getInteractiveStateAttrs,
  getOptionStateAttrs,
  getOverlayStateAttrs,
  mergeAriaIds,
} from "./attrs";

describe("attrs", () => {
  it("projects dataAttr, ariaAttr, and merges ARIA id tokens", () => {
    expect(dataAttr(true)).toBe("");
    expect(dataAttr(false)).toBeUndefined();
    expect(ariaAttr(true)).toBe("true");
    expect(ariaAttr(false)).toBeUndefined();
    expect(mergeAriaIds("a", false, null, undefined, "  ", "b")).toBe("a b");
    expect(mergeAriaIds(false, undefined, "")).toBeUndefined();
  });

  it("projects interactive, checkable, option, disclosure, and overlay Qvism attrs", () => {
    expect(
      getInteractiveStateAttrs({
        focused: true,
        focusVisible: false,
        hovered: true,
        active: false,
        disabled: false,
        readOnly: true,
        invalid: true,
        loading: true,
        pressed: true,
      }),
    ).toEqual({
      "data-focus": "",
      "data-focus-visible": undefined,
      "data-hover": "",
      "data-active": undefined,
      "data-disabled": undefined,
      "data-readonly": "",
      "data-invalid": "",
      "data-loading": "",
      "data-pressed": "",
    });

    expect(
      getCheckableStateAttrs({
        checked: true,
        indeterminate: false,
        focused: false,
        focusVisible: false,
        hovered: false,
        active: false,
        disabled: false,
      }),
    ).toEqual({
      "data-checked": "",
      "data-indeterminate": undefined,
      "data-focus": undefined,
      "data-focus-visible": undefined,
      "data-hover": undefined,
      "data-active": undefined,
      "data-disabled": undefined,
    });

    expect(getOptionStateAttrs({ selected: true, highlighted: true, disabled: false })).toEqual({
      "data-selected": "",
      "data-highlighted": "",
      "data-disabled": undefined,
    });

    expect(getDisclosureStateAttrs({ open: true, hidden: false, disabled: true })).toEqual({
      "data-open": "",
      "data-hidden": undefined,
      "data-disabled": "",
    });

    expect(
      getOverlayStateAttrs({
        open: true,
        hidden: false,
        positioned: true,
        instant: false,
        side: "bottom",
        alignment: "start",
      }),
    ).toEqual({
      "data-open": "",
      "data-hidden": undefined,
      "data-positioned": "",
      "data-instant": undefined,
      "data-side": "bottom",
      "data-alignment": "start",
    });
  });
});
