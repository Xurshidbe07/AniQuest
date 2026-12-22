import { describe, expect, it } from "vitest";
import { clamp, formatNumber } from "@/lib/utils";

describe("utils", () => {
  it("clamps values into a range", () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(99, 0, 10)).toBe(10);
  });

  it("formats numbers", () => {
    expect(formatNumber(1234, "en")).toBe("1,234");
  });
});
