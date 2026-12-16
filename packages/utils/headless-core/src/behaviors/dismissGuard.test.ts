import { describe, expect, it } from "bun:test";
import { dismissGuard, type DismissReason } from "./dismissGuard";

describe("dismissGuard", () => {
  interface Options {
    closeOnInteractOutside?: boolean;
    closeOnEscape?: boolean;
  }

  const guard = dismissGuard<Options>({
    "outside-press": (options) => options.closeOnInteractOutside ?? true,
    escape: (options) => options.closeOnEscape ?? true,
  });

  const strict: Options = { closeOnInteractOutside: false, closeOnEscape: false };

  it("rejects a close whose policy returns false", () => {
    expect(guard(false, { reason: "outside-press" }, strict)).toBe(false);
    expect(guard(false, { reason: "escape" }, strict)).toBe(false);
  });

  it("allows a close whose policy returns true", () => {
    expect(guard(false, { reason: "outside-press" }, {})).toBe(true);
    expect(guard(false, { reason: "escape" }, { closeOnEscape: true })).toBe(true);
  });

  it("allows reasons without a policy", () => {
    expect(guard(false, { reason: "trigger" }, strict)).toBe(true);
    expect(guard(false, { reason: "focus-out" }, strict)).toBe(true);
    expect(guard(false, { reason: "back" }, strict)).toBe(true);
  });

  it("always allows opening", () => {
    expect(guard(true, { reason: "outside-press" }, strict)).toBe(true);
    expect(guard(true, undefined, strict)).toBe(true);
  });

  it("always allows a programmatic close", () => {
    expect(guard(false, undefined, strict)).toBe(true);
    expect(guard(false, {}, strict)).toBe(true);
    expect(guard(false, { reason: "programmatic" }, strict)).toBe(true);
  });

  it("judges component-specific reasons through a widened union", () => {
    const handleGuard = dismissGuard<{ dismissible: boolean }, DismissReason | "handle-press">({
      "handle-press": (options) => options.dismissible,
    });

    expect(handleGuard(false, { reason: "handle-press" }, { dismissible: false })).toBe(false);
    expect(handleGuard(false, { reason: "trigger" }, { dismissible: false })).toBe(true);
  });
});
