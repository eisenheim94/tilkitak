import { describe, expect, it } from "vitest";
import { isValidEmail } from "./email";

describe("isValidEmail", () => {
  it("accepts a plain address", () => {
    expect(isValidEmail("a@b.co")).toBe(true);
  });

  it("trims surrounding whitespace", () => {
    expect(isValidEmail("  a@b.co  ")).toBe(true);
  });

  it("rejects a missing domain dot", () => {
    expect(isValidEmail("a@b")).toBe(false);
  });

  it("rejects whitespace inside the address", () => {
    expect(isValidEmail("a b@c.d")).toBe(false);
  });

  it("rejects empty and whitespace-only input", () => {
    expect(isValidEmail("")).toBe(false);
    expect(isValidEmail("   ")).toBe(false);
  });
});
