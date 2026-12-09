import { describe, expect, it } from "bun:test";

import {
  digitsOnly,
  normalizeBirthDate,
  planDistribution,
  shouldClampMaskedCaret,
} from "./segmentedInput";

describe("planDistribution", () => {
  it("distributes text across segments and focuses the end of the last filled segment", () => {
    const plan = planDistribution({
      lengths: [6, 1],
      flags: [{}, {}],
      startIndex: 0,
      text: "9312051234567",
    });

    expect(plan).toEqual({
      updates: { 0: "931205", 1: "1" },
      focusIndex: 1,
      focusCaret: "end",
    });
  });

  it("focuses the next segment at caret 0 when the last written segment is full and has a next segment", () => {
    const plan = planDistribution({
      lengths: [4, 4, 4],
      flags: [{}, {}, {}],
      startIndex: 0,
      text: "1234",
    });

    expect(plan).toEqual({
      updates: { 0: "1234" },
      focusIndex: 1,
      focusCaret: 0,
    });
  });

  it("stays in the current segment when the chunk does not fill it", () => {
    const plan = planDistribution({
      lengths: [4, 4],
      flags: [{}, {}],
      startIndex: 0,
      text: "12",
    });

    expect(plan).toEqual({
      updates: { 0: "12" },
      focusIndex: 0,
      focusCaret: "end",
    });
  });

  it("starts distribution from a non-zero startIndex", () => {
    const plan = planDistribution({
      lengths: [2, 2, 2],
      flags: [{}, {}, {}],
      startIndex: 1,
      text: "3456",
    });

    expect(plan).toEqual({
      updates: { 1: "34", 2: "56" },
      focusIndex: 2,
      focusCaret: "end",
    });
  });

  it("stops before a masked segment and focuses it", () => {
    const plan = planDistribution({
      lengths: [4, 4, 4, 4],
      flags: [{}, {}, { masked: true }, { masked: true }],
      startIndex: 0,
      text: "1234567890123456",
    });

    expect(plan).toEqual({
      updates: { 0: "1234", 1: "5678" },
      focusIndex: 2,
      focusCaret: 0,
    });
  });

  it("stops before a readOnly segment and focuses it", () => {
    const plan = planDistribution({
      lengths: [4, 4, 4],
      flags: [{}, { readOnly: true }, {}],
      startIndex: 0,
      text: "12345678",
    });

    expect(plan).toEqual({
      updates: { 0: "1234" },
      focusIndex: 1,
      focusCaret: 0,
    });
  });

  it("stops before a disabled segment and stays at the current segment when stopOnDisabled is true", () => {
    const plan = planDistribution({
      lengths: [4, 4, 4],
      flags: [{}, { disabled: true }, {}],
      startIndex: 0,
      text: "12345678",
      stopOnDisabled: true,
    });

    expect(plan).toEqual({
      updates: { 0: "1234" },
      focusIndex: 0,
      focusCaret: "end",
    });
  });

  it("continues into a disabled segment when stopOnDisabled is false", () => {
    const plan = planDistribution({
      lengths: [4, 4],
      flags: [{}, { disabled: true }],
      startIndex: 0,
      text: "12345678",
      stopOnDisabled: false,
    });

    expect(plan).toEqual({
      updates: { 0: "1234", 1: "5678" },
      focusIndex: 1,
      focusCaret: "end",
    });
  });

  it("returns empty updates when startIndex is out of bounds", () => {
    expect(
      planDistribution({
        lengths: [4, 4],
        flags: [{}, {}],
        startIndex: -1,
        text: "1234",
      }),
    ).toEqual({ updates: {}, focusIndex: -1, focusCaret: "end" });
  });
});

describe("digitsOnly", () => {
  it("removes all non-digit characters", () => {
    expect(digitsOnly("1234-5678 ab90")).toBe("1234567890");
    expect(digitsOnly("abc")).toBe("");
  });
});

describe("normalizeBirthDate", () => {
  it("normalizes separated dates to 6 or 8 digits", () => {
    expect(normalizeBirthDate("2000-01-01", 6)).toBe("000101");
    expect(normalizeBirthDate("2000-01-01", 8)).toBe("20000101");
    expect(normalizeBirthDate("1990. 1. 2.", 6)).toBe("900102");
  });

  it("handles compact dates according to allowCompact", () => {
    expect(normalizeBirthDate("19931205", 6)).toBe("931205");
    expect(normalizeBirthDate("19931205", 6, { allowCompact: false })).toBeNull();
  });

  it("returns null for unsupported lengths or non-date strings", () => {
    expect(normalizeBirthDate("2000-01-01", 4)).toBeNull();
    expect(normalizeBirthDate("not-a-date", 6)).toBeNull();
  });
});

describe("shouldClampMaskedCaret", () => {
  it("allows caret at end and full selection by default", () => {
    expect(shouldClampMaskedCaret({ start: 2, end: 2, length: 2 })).toBe(false);
    expect(shouldClampMaskedCaret({ start: 0, end: 2, length: 2 })).toBe(false);
    expect(shouldClampMaskedCaret({ start: 0, end: 0, length: 2 })).toBe(true);
    expect(shouldClampMaskedCaret({ start: 1, end: 2, length: 2 })).toBe(true);
  });

  it("supports disallowing select-all and allowing caret past end", () => {
    expect(
      shouldClampMaskedCaret({
        start: 0,
        end: 2,
        length: 2,
        allowSelectAll: false,
        allowPastEnd: true,
      }),
    ).toBe(true);

    expect(
      shouldClampMaskedCaret({
        start: 3,
        end: 3,
        length: 2,
        allowSelectAll: false,
        allowPastEnd: true,
      }),
    ).toBe(false);

    expect(
      shouldClampMaskedCaret({
        start: 0,
        end: 0,
        length: 2,
        allowSelectAll: false,
        allowPastEnd: true,
      }),
    ).toBe(true);
  });
});
