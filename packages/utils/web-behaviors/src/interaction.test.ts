import { describe, expect, it } from "bun:test";
import {
  getPressKeyAction,
  INITIAL_INTERACTION_STATE,
  INITIAL_KEYED_INTERACTION_STATE,
  isNativeInteractiveElement,
  resolveFocusVisible,
  shouldPreventPointerFocusLoss,
  stepInteractionState,
  stepKeyedInteractionState,
  supportsCssSelector,
} from "./interaction";

describe("interaction", () => {
  it("resolves focus-visible and pointer focus-loss guard", () => {
    const button = document.createElement("button");

    Object.defineProperty(button, "matches", {
      value: (selector: string): boolean => selector === ":focus-visible",
    });

    expect(resolveFocusVisible(button, { isSupported: true })).toBe(true);
    expect(resolveFocusVisible(button, { isSupported: false })).toBe(false);
    expect(resolveFocusVisible(null, { isSupported: true })).toBe(false);
    expect(typeof supportsCssSelector(":focus-visible")).toBe("boolean");

    expect(shouldPreventPointerFocusLoss(true, "mouse")).toBe(true);
    expect(shouldPreventPointerFocusLoss(true, "touch")).toBe(false);
    expect(shouldPreventPointerFocusLoss(false, "mouse")).toBe(false);
  });

  it("steps single and keyed interaction state and ignores disabled pointer events", () => {
    expect(
      stepInteractionState(INITIAL_INTERACTION_STATE, { type: "pointerMove" }, { disabled: true }),
    ).toBe(INITIAL_INTERACTION_STATE);

    const hovered = stepInteractionState(INITIAL_INTERACTION_STATE, { type: "pointerMove" });
    const active = stepInteractionState(hovered, { type: "pointerDown" });
    const focused = stepInteractionState(active, { type: "focus", focusVisible: true });
    expect(focused).toEqual({ hovered: true, active: true, focused: true, focusVisible: true });

    const left = stepInteractionState(focused, { type: "pointerLeave" });
    expect(left).toEqual({ hovered: false, active: false, focused: true, focusVisible: true });

    const keyed = stepKeyedInteractionState(INITIAL_KEYED_INTERACTION_STATE, {
      type: "focus",
      value: "a",
      focusVisible: true,
    });

    expect(keyed.focusedValue).toBe("a");

    expect(stepKeyedInteractionState(keyed, { type: "blur", clearFocusVisible: true })).toEqual(
      INITIAL_KEYED_INTERACTION_STATE,
    );
  });

  it("identifies native interactive elements and computes non-native press key actions", () => {
    const button = document.createElement("button");
    const linkWithHref = document.createElement("a");
    linkWithHref.setAttribute("href", "#");
    const linkWithoutHref = document.createElement("a");
    const div = document.createElement("div");

    expect(isNativeInteractiveElement(button)).toBe(true);
    expect(isNativeInteractiveElement(linkWithHref)).toBe(true);
    expect(isNativeInteractiveElement(linkWithoutHref)).toBe(false);
    expect(isNativeInteractiveElement(div)).toBe(false);

    expect(getPressKeyAction({ key: "Enter", currentTarget: div })).toEqual({
      shouldPreventDefault: true,
      shouldActivate: true,
    });

    expect(getPressKeyAction({ key: " ", currentTarget: div }, { activateOn: "keydown" })).toEqual({
      shouldPreventDefault: true,
      shouldActivate: false,
    });

    expect(getPressKeyAction({ key: " ", currentTarget: div }, { activateOn: "keyup" })).toEqual({
      shouldPreventDefault: true,
      shouldActivate: true,
    });

    expect(getPressKeyAction({ key: "Enter", currentTarget: button })).toEqual({
      shouldPreventDefault: false,
      shouldActivate: false,
    });

    expect(getPressKeyAction({ key: "Enter", repeat: true, currentTarget: div })).toEqual({
      shouldPreventDefault: false,
      shouldActivate: false,
    });
  });
});
