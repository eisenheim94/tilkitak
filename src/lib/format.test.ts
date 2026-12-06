import { describe, expect, it } from "vitest";
import { formatClock, formatPrice } from "./format";

describe("formatPrice", () => {
  it("groups thousands and appends the currency", () => {
    expect(formatPrice(2700)).toBe("2 700 грн");
    expect(formatPrice(950)).toBe("950 грн");
    expect(formatPrice(12500)).toBe("12 500 грн");
  });

  it("treats non-finite input as zero", () => {
    expect(formatPrice(NaN)).toBe("0 грн");
  });
});

describe("formatClock", () => {
  it("formats milliseconds as mm:ss", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(83500)).toBe("01:23");
    expect(formatClock(-5)).toBe("00:00");
    expect(formatClock(3599999)).toBe("59:59");
    expect(formatClock(NaN)).toBe("00:00");
    expect(formatClock(Infinity)).toBe("00:00");
  });
});
