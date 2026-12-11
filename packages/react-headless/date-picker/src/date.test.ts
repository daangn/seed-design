import { describe, expect, it } from "bun:test";
import { resolveWeekStartsOn } from "./date";

describe("resolveWeekStartsOn", () => {
  it("locale의 지역에서 주 시작일을 유도하고, 지정한 값을 우선한다", () => {
    expect(resolveWeekStartsOn("ko-KR")).toBe(0);
    expect(resolveWeekStartsOn("en-US")).toBe(0);
    expect(resolveWeekStartsOn("en-GB")).toBe(1);
    expect(resolveWeekStartsOn("de-DE")).toBe(1);
    expect(resolveWeekStartsOn("en-GB", 6)).toBe(6);
  });
});
