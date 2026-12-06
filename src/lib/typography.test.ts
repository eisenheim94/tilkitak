import { describe, expect, it } from "vitest";
import { nbspBeforeDash } from "./typography";

describe("nbspBeforeDash", () => {
  it("binds an em dash to the word before it", () => {
    expect(nbspBeforeDash("Records — незалежний лейбл")).toBe("Records — незалежний лейбл");
  });

  it("binds an en dash too", () => {
    expect(nbspBeforeDash("2023 – 2024")).toBe("2023 – 2024");
  });

  it("handles every dash in the text", () => {
    expect(nbspBeforeDash("а — б — в")).toBe("а — б — в");
  });

  it("keeps the space after the dash a normal space, so the line can still break there", () => {
    expect(nbspBeforeDash("а — б")).toContain("— б");
  });

  it("binds a dash that comes after a line break", () => {
    expect(nbspBeforeDash("перший рядок\n — другий")).toBe("перший рядок\n\u00A0— другий");
  });

  it("leaves a dash that already has a no-break space before it unchanged", () => {
    const text = "Records\u00A0— лейбл";
    expect(nbspBeforeDash(text)).toBe(text);
    expect(nbspBeforeDash(nbspBeforeDash("а — б"))).toBe("а\u00A0— б");
  });

  it("leaves hyphens, dashes without a space before them and plain text alone", () => {
    expect(nbspBeforeDash("кінець-кінців")).toBe("кінець-кінців");
    expect(nbspBeforeDash("а—б")).toBe("а—б");
    expect(nbspBeforeDash("без тире")).toBe("без тире");
    expect(nbspBeforeDash("")).toBe("");
  });
});
